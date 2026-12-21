#!/usr/bin/env node
/**
 * Deletes archived prototypes nobody opened for ARCHIVE_GRACE_DAYS (see prototypes/archive.ts).
 *
 *   node prototypes/scripts/archive-cleanup.mjs                 dry run: lists what is due and what would go
 *   node prototypes/scripts/archive-cleanup.mjs --apply         removes the registry entries and folders
 *   node prototypes/scripts/archive-cleanup.mjs --today 2027-01-20   pretend it is another day
 *
 * An entry is due when today is after its delete date: the later of `archivedOn` and its last
 * open in archive-opens.json, plus the grace days. Its registry entry is removed. Its folder (and
 * shared folders only it used) is deleted only when no remaining entry, no production file and no
 * test imports it, directly or through another folder. Run from the repo root.
 */
import fs from 'node:fs';
import path from 'node:path';

const GRACE_DAYS = 30; // keep in step with ARCHIVE_GRACE_DAYS in prototypes/archive-shared.ts
const ROOT = process.cwd();
const PROTO = path.join(ROOT, 'prototypes');
const ENTRIES = path.join(PROTO, 'entries');
const REGISTRY = path.join(PROTO, 'registry.ts');
const OPENS = path.join(PROTO, 'archive-opens.json');
const ALWAYS_KEEP = new Set(['template', '.impeccable']);
const SKIP_DIRS = new Set(['node_modules', '.git', 'prototypes', 'coverage', 'storybook-static']);

if (!fs.existsSync(REGISTRY)) {
  console.error('Run this from the repo root (prototypes/registry.ts not found).');
  process.exit(1);
}

const args = process.argv.slice(2);
const apply = args.includes('--apply');
const todayArg = args[args.indexOf('--today') + 1];
const today = args.includes('--today') ? todayArg : new Date().toISOString().slice(0, 10);

const addDays = (iso, days) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

// ── Registry entries ──────────────────────────────────────────────────────────
const registry = fs.readFileSync(REGISTRY, 'utf8');
const blockRe = /^ {2}\{\r?\n(?: {4}\/\/.*\r?\n)* {4}key: '([^']+)',[\s\S]*?^ {2}\},\r?\n/gm;
const entries = [];
for (const m of registry.matchAll(blockRe)) {
  const block = m[0];
  const folder = block.match(/import\('\.\/entries\/([^/']+)\//)?.[1];
  const archivedOn = block.match(/archivedOn: '(\d{4}-\d{2}-\d{2})'/)?.[1];
  entries.push({ key: m[1], block, folder, archivedOn });
}

let opens = {};
try {
  opens = JSON.parse(fs.readFileSync(OPENS, 'utf8'));
} catch {
  // no opens recorded yet
}

for (const e of entries) {
  if (!e.archivedOn) continue;
  const lastOpen = opens[e.key]?.slice(0, 10);
  e.deleteAfter = addDays(lastOpen && lastOpen > e.archivedOn ? lastOpen : e.archivedOn, GRACE_DAYS);
}

const due = entries.filter((e) => e.deleteAfter && today > e.deleteAfter);
const remaining = entries.filter((e) => !due.includes(e));

// ── Folder import graph ───────────────────────────────────────────────────────
const folders = fs
  .readdirSync(ENTRIES, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);
const folderSet = new Set(folders);
const importRe = /(?:entries\/|['"]\.\.\/)([a-z0-9-]+)(?=[/'"])/g;

function walk(dir, onFile) {
  for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) {
      if (!SKIP_DIRS.has(d.name) && !d.name.startsWith('.next')) walk(p, onFile);
    } else if (/\.(tsx?|jsx?|mjs|scss|css)$/.test(d.name)) {
      onFile(p);
    }
  }
}

const deps = new Map(folders.map((f) => [f, new Set()]));
for (const f of folders) {
  walk(path.join(ENTRIES, f), (file) => {
    for (const m of fs.readFileSync(file, 'utf8').matchAll(importRe)) {
      if (m[1] !== f && folderSet.has(m[1])) deps.get(f).add(m[1]);
    }
  });
}

// Production code and tests that import prototype entries (real imports, not comments).
const prodRe = /(?:from|import\(|@use|@import|require\()\s*['"][^'"]*prototypes\/entries\/([a-z0-9-]+)/g;
const prodUsers = new Map();
for (const d of fs.readdirSync(ROOT, { withFileTypes: true })) {
  if (!d.isDirectory() || SKIP_DIRS.has(d.name) || d.name.startsWith('.')) continue;
  walk(path.join(ROOT, d.name), (file) => {
    for (const m of fs.readFileSync(file, 'utf8').matchAll(prodRe)) {
      if (!prodUsers.has(m[1])) prodUsers.set(m[1], path.relative(ROOT, file));
    }
  });
}

function closure(starts) {
  const seen = new Set();
  const stack = [...starts];
  while (stack.length) {
    const f = stack.pop();
    if (!f || seen.has(f) || !folderSet.has(f)) continue;
    seen.add(f);
    stack.push(...deps.get(f));
  }
  return seen;
}

const keep = closure([...remaining.map((e) => e.folder), ...prodUsers.keys(), ...ALWAYS_KEEP]);
const candidates = closure(due.map((e) => e.folder));
const deleteFolders = [...candidates].filter((f) => !keep.has(f)).sort();
const keptFolders = [...candidates].filter((f) => keep.has(f)).sort();

// ── Report ────────────────────────────────────────────────────────────────────
const archived = entries.filter((e) => e.archivedOn);
console.log(`Today ${today}. ${archived.length} archived, ${due.length} due for deletion.\n`);

if (!due.length) {
  const next = archived.map((e) => e.deleteAfter).sort()[0];
  console.log(next ? `Nothing to delete. The first delete date is ${next}.` : 'Nothing is archived.');
  process.exit(0);
}

console.log('Registry entries to remove:');
for (const e of due) console.log(`  - ${e.key}  (delete after ${e.deleteAfter})`);
console.log('\nFolders to delete:');
for (const f of deleteFolders) console.log(`  - prototypes/entries/${f}`);
if (keptFolders.length) {
  console.log('\nFolders kept because something still imports them:');
  for (const f of keptFolders) {
    const why = prodUsers.has(f)
      ? `production: ${prodUsers.get(f)}`
      : `used by ${
          [...keep]
            .filter((k) => deps.get(k)?.has(f))
            .slice(0, 3)
            .join(', ') || 'a kept entry'
        }`;
    console.log(`  - ${f}  (${why})`);
  }
}

if (!apply) {
  console.log('\nDry run. Add --apply to delete.');
  process.exit(0);
}

let next = registry;
for (const e of due) next = next.replace(e.block, '');
fs.writeFileSync(REGISTRY, next, 'utf8');
for (const f of deleteFolders) fs.rmSync(path.join(ENTRIES, f), { recursive: true, force: true });
for (const e of due) delete opens[e.key];
if (fs.existsSync(OPENS)) fs.writeFileSync(OPENS, `${JSON.stringify(opens, null, 2)}\n`, 'utf8');

console.log(
  `\nDone: removed ${due.length} entries and ${deleteFolders.length} folders. Run npm run build or tsc to check.`,
);
