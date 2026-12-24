/** @jest-environment node */
import path from 'path';
import * as sass from 'sass';

/*
 * LAB-3727: the shared toast container must never be wider than the screen. Below 480px react-toastify pins it to the
 * screen's left edge, so a 430px minimum ran off the right edge on a 390px or 360px phone. From 431px up it stays 430px.
 */
const root = process.cwd();
const css = sass
  .compile(path.join(root, 'components/core/ToastContainer/ToastContainer.module.scss'), { loadPaths: [root] })
  .css.replace(/\/\*[\s\S]*?\*\//g, '');
const rootRule = css.match(/(?:^|\n)\.root \{([^}]*)\}/)![1];

describe('toast container width', () => {
  it('is at least 430px wide, but never wider than the screen', () => {
    expect(rootRule).toMatch(/min-width: min\(var\(--toast-default-width\), 100vw\);/);
    expect(rootRule).toMatch(/--toast-default-width: 430px;/);
    expect(rootRule).toMatch(/max-width: min\(500px, 100vw\);/);
  });

  it('keeps its 16px side padding on phones', () => {
    expect(css).toMatch(/@media only screen and \(max-width: 480px\) \{\s*\.root \{\s*padding-inline: 16px;/);
  });
});
