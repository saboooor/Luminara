import { beforeAll, describe, expect, it } from 'vite-plus/test';
import { getMarkdownItems } from '../../routes/docs/layout';
import { searchGuides } from './index';
import { commandSections } from './remark-docs-audience';
import type { MarkdownItems } from './types';

describe('handbook command lookup', () => {
  let guides: MarkdownItems;
  beforeAll(async () => {
    guides = await getMarkdownItems();
  });

  it.each([
    ['/sethome', 'travel/homes-and-requests/#save-a-home'],
    ['/home', 'travel/homes-and-requests/#save-a-home'],
    ['tpdeny', 'travel/homes-and-requests/#meet-a-friend'],
    ['/warp', 'travel/homes-and-requests/#public-destinations'],
    ['/r', 'social/chat-and-discord/#chat-clearly'],
    ['  /AH   seLL  ', 'economy/auction-selling/#create-a-listing'],
    ['/disc effect te', 'social/music-discs/#audio-effects-and-filters'],
    ['/disc burn', 'social/music-discs/#find-and-burn-audio'],
  ])(
    'links %s to the matching section in the compiled guides',
    (query, target) => {
      expect(searchGuides(guides, query)[0].href).toBe(`/docs/${target}`);
    }
  );

  it('shows one example per guide and preserves its argument syntax', () => {
    const matches = searchGuides(guides, '/ah sell');
    expect(matches).toHaveLength(1);
    expect(matches[0].command).toBe('/ah sell <price> [buyout]');
    expect(searchGuides(guides, '/ah missingcommand')).toEqual([]);
  });

  it('retains ordinary multi-term, path and keyword searches', () => {
    const home = '/docs/travel/homes-and-requests/';
    for (const query of ['  TRAVEL  friends  ', home, 'sethome']) {
      expect(searchGuides(guides, query)[0]).toMatchObject({
        path: home,
        href: home,
      });
    }
  });

  it('keeps the website index out of the in-game feed', async () => {
    const game = await getMarkdownItems('minecraft');
    expect(Object.values(game).some((item) => 'commands' in item)).toBe(false);
  });

  it('skips fenced code and route paths, keeping the first section for each example', () => {
    const commands = commandSections({
      type: 'root',
      children: [
        { type: 'inlineCode', value: '/help' },
        { type: 'heading' },
        { type: 'inlineCode', value: '/docs/travel/' },
        { type: 'code', value: '/unrelated' },
        {
          type: 'paragraph',
          children: [{ type: 'inlineCode', value: '/ah  sell' }],
        },
        { type: 'heading' },
        { type: 'inlineCode', value: '/ah sell' },
      ],
    });
    expect(commands).toEqual({ '/help': -1, '/ah sell': 0 });
  });
});
