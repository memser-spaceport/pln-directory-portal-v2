const MARKDOWN_IMAGE = /!\[[^\]]*\]\([^)]+\)/g;

/**
 * Strips HTML markup from a string, returning plain text. Markdown images leave nothing behind, and a non-breaking
 * space becomes a plain one. A `<template>` does not load images or run handlers of the markup it parses.
 */
export function stripHtml(html: string | undefined | null): string {
  if (!html) return '';

  const template = document.createElement('template');
  template.innerHTML = html.replace(MARKDOWN_IMAGE, '').replace(/&nbsp;|\u00a0/g, ' ');
  return template.content.textContent || '';
}
