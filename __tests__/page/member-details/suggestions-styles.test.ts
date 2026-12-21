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
    '.twoLines.twoLines{-webkit-line-clamp:2}',
  );
});

it('in the capped team rail the card keeps its height and the news list gives it up', () => {
  const rail = css('components/page/team-details/TeamNews/TeamNewsRail.module.scss');

  expect(rail).toContain('.suggestedCard{flex-shrink:0}');
  expect(rail).toContain('.newsPanel+.suggestedCard{margin-top:16px}');
});

it('with suggestions both columns stay on screen at 1024px: the main column gives up width', () => {
  expect(css('app/members/[id]/page.module.scss')).toMatch(
    /@media[^{]*min-width: ?960px[^{]*{[^@]*\.withSuggestions \.content{flex-shrink:1;min-width:0}/,
  );
  expect(css('app/teams/[id]/TeamProfileLayout.module.scss')).toMatch(
    /@media[^{]*min-width: ?960px[^{]*{[^@]*\.withSuggestions \.mainCol{flex-shrink:1;min-width:0}/,
  );
});
