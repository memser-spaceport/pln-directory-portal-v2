import { processPostContent } from '@/components/page/forum/Post';
import { stripHtml } from '@/providers/PushNotificationsProvider/utils/stripHtml';

/* LAB-3835: the text of a notification without the forum's code. The old way is written out here to compare with. */
function throughForumCode(html: string) {
  const div = document.createElement('div');
  div.innerHTML = processPostContent(html).processedContent;
  return div.textContent || '';
}

it.each([
  ['tags', '<p>Hello <b>Ada</b>,<br>see <a href="https://x.test">this</a></p><ul><li>one</li><li>two</li></ul>'],
  ['entities', 'a &lt; b &amp;&amp; c &gt; d &quot;q&quot; &#39;s&#39;'],
  ['non-breaking spaces', 'one&nbsp;two\u00a0three'],
  ['a markdown image', 'before ![my cat](https://x.test/cat.png#w=50,f=left) after'],
  ['a markdown link stays', 'see [docs](https://x.test)'],
  ['a loose < sign', 'if a <b then c < d'],
  ['plain text', 'New reply in "Office hours"'],
])('gives the same text as before: %s', (_, html) => {
  expect(stripHtml(html)).toBe(throughForumCode(html));
});

it('leaves no markup or image text, and accepts nothing', () => {
  expect(stripHtml('<p>Hi&nbsp;<i>you</i> ![cat](https://x.test/c.png)</p>')).toBe('Hi you ');
  expect(stripHtml(undefined)).toBe('');
  expect(stripHtml(null)).toBe('');
});
