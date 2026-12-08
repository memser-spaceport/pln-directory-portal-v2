'use client';

import { useState } from 'react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { funding, money, type Person } from './v4Mocks';
import s from './V4Registry.module.scss';

export function Evidence({ source }: { source: string }) {
  return (
    <a
      className={s.source}
      href="#fixture-sources"
      onClick={() => document.getElementById('fixture-sources')?.setAttribute('open', '')}
    >
      {source} ↗
    </a>
  );
}

export function Profile({
  person,
  member,
  claimed,
  directoryOnly,
  onClaim,
  onRemove,
  onBack,
}: {
  person: Person;
  member: boolean;
  claimed: boolean;
  directoryOnly: boolean;
  onClaim: () => void;
  onRemove: () => void;
  onBack: () => void;
}) {
  const [step, setStep] = useState<'profile' | 'method' | 'review' | 'orcid' | 'email' | 'manual' | 'remove' | 'done'>(
    'profile',
  );
  const [hideWork, setHideWork] = useState(false);
  const [current, setCurrent] = useState('');
  const [result, setResult] = useState('');
  const tracked = person.tracked && !claimed;
  const privateView = member || claimed;
  const row = (label: string, value: string) => (
    <li>
      <span>
        {label}: {value}
      </span>{' '}
      <Evidence source={person.source} />
    </li>
  );

  return (
    <article className={s.profile}>
      <button className={s.textButton} type="button" onClick={onBack}>
        ‹ Back to researchers
      </button>
      <header className={s.panel}>
        <p className={s.eyebrow}>Researcher profile</p>
        <h1>{person.name}</h1>
        <Badge>{tracked ? 'Unclaimed · from public sources' : 'Claimed'}</Badge>
        <ul className={s.facts}>
          {row('Name', person.name)}
          {row('Affiliation', person.affiliation)}
          {row('Field', person.field)}
          {row('Sub-field', person.topic)}
        </ul>
        {tracked && (
          <div className={s.actions}>
            <Button onClick={() => setStep('method')}>Is this you? Claim it</Button>
            <Button style="border" onClick={() => setStep('remove')}>
              Remove me
            </Button>
          </div>
        )}
        {!tracked && privateView && (
          <Button onClick={() => setResult('Intro request previewed. No message was sent.')}>Request an intro</Button>
        )}
      </header>
      {step === 'method' && (
        <section className={s.panel}>
          <h2>Verify your profile</h2>
          <p>Choose a mock method. Do not enter real account details.</p>
          <div className={s.actions}>
            <Button onClick={() => setStep('review')}>Sign in with ORCID</Button>
            <Button style="border" onClick={() => setStep('review')}>
              Verify work email
            </Button>
          </div>
          <div className={s.actions}>
            <button type="button" className={s.textButton} onClick={() => setStep('orcid')}>
              Preview ORCID mismatch
            </button>
            <button type="button" className={s.textButton} onClick={() => setStep('email')}>
              Preview email domain mismatch
            </button>
          </div>
        </section>
      )}
      {(step === 'orcid' || step === 'email') && (
        <section className={s.panel} role="alert">
          <h2>{step === 'orcid' ? 'ORCID does not match' : 'Email domain does not match'}</h2>
          <div className={s.actions}>
            <Button style="border" onClick={() => setStep('method')}>
              Choose another method
            </Button>
            <Button onClick={() => setStep('manual')}>Ask the PL team to verify</Button>
          </div>
        </section>
      )}
      {step === 'manual' && (
        <p className={s.panel} role="status">
          Verification request previewed. No message was sent.
        </p>
      )}
      {step === 'review' && (
        <section className={s.panel}>
          <h2>Review your private draft</h2>
          <label>
            <input type="checkbox" checked={hideWork} onChange={(e) => setHideWork(e.target.checked)} /> Hide “
            {person.work}”
          </label>
          <label className={s.label}>
            Current work
            <input
              value={current}
              maxLength={120}
              onChange={(e) => setCurrent(e.target.value)}
              placeholder="Describe your work in this preview"
            />
          </label>
          <div className={s.actions}>
            <Button
              onClick={() => {
                onClaim();
                setStep('done');
              }}
            >
              Confirm claim
            </Button>
            <Button
              style="border"
              onClick={() => {
                setStep('profile');
                setHideWork(false);
                setCurrent('');
              }}
            >
              Cancel
            </Button>
          </div>
        </section>
      )}
      {step === 'done' && (
        <p className={s.panel} role="status">
          Profile claimed in this preview. Nothing was saved.
        </p>
      )}
      {step === 'remove' && (
        <section className={s.panel}>
          <h2>Remove this tracked profile?</h2>
          <p>This only hides the profile in this preview.</p>
          <div className={s.actions}>
            <Button onClick={onRemove}>Hide mock profile</Button>
            <Button style="border" onClick={() => setStep('profile')}>
              Cancel
            </Button>
          </div>
        </section>
      )}
      {result && <p role="status">{result}</p>}
      <section className={s.panel}>
        <h2>Public work</h2>
        {claimed && hideWork ? (
          <p>This work is hidden in the preview.</p>
        ) : (
          <p>
            {person.work} <Evidence source={person.source} />
          </p>
        )}
      </section>
      {!directoryOnly && (
        <section className={s.panel}>
          <h2>Grants received</h2>
          {funding
            .filter((event) => event.recipient === person.id)
            .map((event) => (
              <p key={event.id}>
                {event.funder} · {money(event.amount)} · {event.year} <Evidence source="Grant record" />
              </p>
            ))}
          {!funding.some((event) => event.recipient === person.id) && <p>No grants in this sample.</p>}
        </section>
      )}
      {privateView && (
        <section className={s.panel}>
          <h2>Approved member view</h2>
          <p>
            Co-author: Eli Briar <Evidence source="OpenAlex" />
          </p>
          <p>
            Related team: {person.affiliation} <Evidence source={person.source} />
          </p>
          {person.featured && (
            <p>
              Featured by a curator <Evidence source="Curator note" />
            </p>
          )}
          {claimed && current && <p>Current work: {current}</p>}
        </section>
      )}
    </article>
  );
}
