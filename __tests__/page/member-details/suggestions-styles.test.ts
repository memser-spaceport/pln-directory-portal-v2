/** @jest-environment node */
/** LAB-3731: rules jsdom can't see, from the compiled SCSS. */
import path from 'path';
import { compile, Logger } from 'sass';

const css = (file: string) =>
  compile(path.join(process.cwd(), file), { loadPaths: [process.cwd()], logger: Logger.silent, style: 'compressed' })
    .css;

it('the phone copy shows below 960px and the rail copy from 960px, by CSS alone', () => {
  const page = css('app/members/[id]/page.module.scss');

  expect(page).toMatch(/(^|})\.suggestionsMobile{display:flex/);
  // A long name must not widen the phone page (LAB-3731).
  expect(page).toMatch(/(^|})\.suggestionsMobile{[^}]*contain:inline-size/);
  expect(page).toMatch(/@media[^{]*min-width: ?960px[^{]*{[^@]*\.suggestionsMobile{display:none}/);
  expect(page).toMatch(/(^|})\.desktopOnly{display:none ?!important}/);
});

it('the description is clamped to two lines and wins over the shared three', () => {
  expect(css('components/common/profile/SuggestedRail/SuggestedRail.module.scss')).toContain(
    // `anywhere`: a long word without spaces wraps and ends with the ellipsis, instead of being cut at the edge.
    '.twoLines.twoLines{-webkit-line-clamp:2;overflow-wrap:anywhere}',
  );
});

it('in the capped team rail the card keeps its height and the news list gives it up', () => {
  const rail = css('components/page/team-details/TeamNews/TeamNewsRail.module.scss');

  expect(rail).toContain('.suggestedCard{flex-shrink:0}');
  expect(rail).toContain('.newsPanel+.suggestedCard{margin-top:16px}');
});

const FROM_960 = String.raw`@media[^{]*min-width: ?960px[^{]*{[^@]*`;

describe('with suggestions both columns stay on screen from 960px: the main column gives up width', () => {
  it('member page, also for an owner and a member with office hours, whose profile has a fixed 900px', () => {
    const page = css('app/members/[id]/page.module.scss');

    expect(page).toMatch(/\.memberDetail__container\.centered{width:900px}/);
    expect(page).toMatch(new RegExp(`${FROM_960}\\.withSuggestions \\.content{flex-shrink:1;min-width:0}`));
    expect(page).toMatch(
      new RegExp(`${FROM_960}\\.withSuggestions \\.memberDetail__container\\.centered{max-width:100%}`),
    );
  });

  it('team page, whose profile has a fixed 900px too, with 12px at the sides', () => {
    const layout = css('app/teams/[id]/TeamProfileLayout.module.scss');

    expect(layout).toMatch(new RegExp(`${FROM_960}\\.withSuggestions{padding-inline:12px[;}]`));
    expect(layout).toMatch(new RegExp(`${FROM_960}\\.withSuggestions \\.mainCol{flex-shrink:1;min-width:0[;}]`));
    expect(css('app/teams/[id]/page.module.css')).toMatch(/\.teamDetail__container{width:900px;max-width:100%}/);
  });
});

describe('nothing sticks out of the narrowed column', () => {
  it.each([
    'ExperienceDetails/components/ExperienceDatesInput',
    'ContributionsDetails/components/ContributionsDatesInput',
  ])('the dates row of a form wraps: %s', (dir) => {
    const row = css(`components/page/member-details/${dir}/${dir.split('/').pop()}.module.scss`);

    expect(row).toMatch(new RegExp(`${FROM_960}\\.body{flex-direction:row;flex-wrap:wrap}`));
    // Two 140px selects and their 8px gap: in the 900px column both dates and the switch stay on one line.
    expect(row).toMatch(new RegExp(`${FROM_960}\\.body>:not\\(:last-child\\){flex:1 1 288px}`));
    // "Present" belongs to End Date: alone on its line it stays on the right, not under Start Date.
    expect(row).toMatch(new RegExp(`${FROM_960}\\.body>:last-child{margin-left:auto}`));
  });

  it('the buttons in the team header wrap', () => {
    const header = css('components/page/team-details/TeamDetails/TeamDetails.module.scss');

    expect(header).toMatch(new RegExp(`${FROM_960}\\.headerActionSlot{max-width:var\\(--team-actions-max, ?60%\\)}`));
    expect(header).toMatch(new RegExp(`${FROM_960}\\.actions{flex-wrap:wrap;justify-content:flex-end}`));
    // Two rows of two for a directory admin, only beside the rail.
    expect(css('app/teams/[id]/TeamProfileLayout.module.scss')).toMatch(
      /@media ?\(min-width: ?960px\) ?and \(max-width: ?1199\.98px\){\.withSuggestions{--team-actions-max: ?280px}}/,
    );
  });
});

it('the team name beside the rail takes two lines, with the badges under it when they do not fit', () => {
  const header = css('components/page/team-details/TeamDetails/TeamDetails.module.scss');
  const layout = css('app/teams/[id]/TeamProfileLayout.module.scss');

  // Without suggestions nothing sets the variables: one line, as before.
  expect(header).toMatch(/(^|})\.teamName{[^}]*-webkit-line-clamp:var\(--team-name-lines, ?1\)/);
  expect(header).toMatch(/(^|})\.teamName{[^}]*overflow-wrap:var\(--team-name-break, ?normal\)/);
  expect(header).toMatch(
    /@media[^{]*min-width: ?640px[^{]*{\.nameAndActions{flex-wrap:var\(--team-badges-wrap, ?nowrap\);gap:6px 8px}/,
  );
  for (const variable of ['--team-name-lines: ?2', '--team-name-break: ?anywhere', '--team-badges-wrap: ?wrap']) {
    expect(layout).toMatch(new RegExp(`${FROM_960}\\.withSuggestions{[^}]*${variable}[;}]`));
  }
});

it('the member card has 16px around it in the rail, except under the Back button and at the end', () => {
  const page = css('app/members/[id]/page.module.scss');

  expect(page).toContain('.suggestionsRail:nth-child(n+3){margin-top:16px}');
  expect(page).toContain('.suggestionsRail:not(:last-child){margin-bottom:16px}');
});

it('a team rail taller than the profile ends 24px above the end of the page', () => {
  const layout = css('app/teams/[id]/TeamProfileLayout.module.scss');

  expect(layout).toMatch(new RegExp(`${FROM_960}\\.withSuggestions{padding-inline:12px;padding-bottom:24px[;}]`));
  // 40px under the profile, as without suggestions.
  expect(layout).toMatch(new RegExp(`${FROM_960}\\.withSuggestions \\.mainCol{[^}]*padding-bottom:16px}`));
});

describe('the team rail in a window lower than its cards (LAB-3777)', () => {
  const rail = css('components/page/team-details/TeamNews/TeamNewsRail.module.scss');

  it('rests below the measured site header, not a fixed 80px', () => {
    expect(rail).toMatch(
      new RegExp(`${FROM_960}\\.rail{[^}]*top:calc\\(var\\(--app-header-height, ?80px\\) - 48px\\)`),
    );
    expect(rail).toMatch(
      new RegExp(`${FROM_960}\\.rail{[^}]*max-height:calc\\(100dvh - var\\(--app-header-height, ?80px\\) \\+ 32px\\)`),
    );
  });

  it('news over suggestions: scrolls on its own at every height, from 960px only', () => {
    expect(rail).toMatch(
      new RegExp(
        `${FROM_960}\\.newsOverCard{max-height:calc\\(100dvh - var\\(--app-header-height, ?80px\\) \\+ 24px\\)}\\.newsOverCard \\.railBody{overflow:hidden auto[;}]`,
      ),
    );
    // The same 40px more in the cap and in the padding: the cards fit as before, and no gap opens under a stuck column.
    expect(rail).toMatch(/\.newsOverCard \.railBody{[^}]*padding:8px 12px 48px 8px;scroll-padding-bottom:48px}/);
    // Same weight as the rail's own cap, so it has to come later.
    expect(rail.indexOf('.newsOverCard{')).toBeGreaterThan(rail.indexOf('+ 32px)'));
    // No height at which the cap is lifted: that put the card at the end of the page.
    expect(rail).not.toMatch(/\(max-height:/);
  });

  it('the news panel keeps a story and its links, and the wheel goes on past the end of the news', () => {
    expect(rail).toContain('.newsOverCard .newsPanel{flex-shrink:0}');
    expect(rail).toContain('.newsOverCard .shrinkable{flex-shrink:1;min-height:350px}');
    expect(rail).toContain('.newsOverCard .newsList{overscroll-behavior:auto}');
  });
});
