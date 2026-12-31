import { type ContentMenu } from '@qwik.dev/router';
import type { GuideMetadata, MarkdownItems } from './types';

const menuItemPriority: Record<string, number> = {
  'Player handbook': 1,
  'Getting Started': 2,
  Travel: 3,
  Protection: 4,
  Economy: 5,
  Progression: 6,
  Vehicles: 7,
  Building: 8,
  Social: 9,
  Gameplay: 10,
};

const label = (part: string) =>
  part
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

export function buildMenu(markdownItems: MarkdownItems): ContentMenu[] {
  type MenuNode = { text: string; href?: string; items?: MenuNode[] };
  const root: MenuNode[] = [];
  for (const [path, metadata] of Object.entries(markdownItems).sort(
    ([a], [b]) => a.localeCompare(b)
  )) {
    const parts = path.split('/').filter(Boolean).slice(1);
    if (!parts.length) {
      root.push({ text: metadata.title, href: '/docs/' });
      continue;
    }
    let items = root;
    for (let i = 0; i < parts.length; i++) {
      const href = `/docs/${parts.slice(0, i + 1).join('/')}/`;
      let item = items.find((entry) => entry.href === href);
      if (!item) {
        item = { text: markdownItems[href]?.title || label(parts[i]), href };
        items.push(item);
      }
      if (i < parts.length - 1) {
        item.items ||= [];
        items = item.items;
      }
    }
  }
  const sort = (items: MenuNode[]) => {
    items.sort(
      (a, b) =>
        (menuItemPriority[a.text || ''] ?? 100) -
          (menuItemPriority[b.text || ''] ?? 100) ||
        (a.text || '').localeCompare(b.text || '')
    );
    items.forEach((item) => item.items && sort(item.items));
  };
  sort(root);
  return root;
}

type GuideMatch = {
  path: string;
  item: GuideMetadata;
  href: string;
  command?: string;
};

type CommandMatch = GuideMatch & { score: number };

function matchCommand(path: string, item: GuideMetadata, prefix: string) {
  if (!item.commands) return;
  const name = prefix.slice(1).split(' ')[0];
  const topics = `${item.title} ${item.keywords || ''}`
    .toLowerCase()
    .split(/\W+/);
  const topic = topics.includes(name) ? 2 : Number(topics.includes(`${name}s`));
  let best: CommandMatch | undefined;
  for (const [command, id] of Object.entries(item.commands)) {
    const value = command.toLowerCase();
    if (!value.startsWith(prefix)) continue;

    // Prefer whole names, then dedicated guides, then the command's usage syntax.
    const complete = value === prefix || value.startsWith(`${prefix} `);
    const signature =
      value === prefix ||
      value.startsWith(`${prefix} <`) ||
      value.startsWith(`${prefix} [`);
    const score = complete ? 1 + topic * 2 + Number(signature) : 0;
    if (!best || score > best.score)
      best = { path, item, href: id ? `${path}#${id}` : path, command, score };
  }
  return best;
}

export function searchGuides(
  markdownItems: MarkdownItems,
  query: string
): GuideMatch[] {
  const text = query.trim().toLowerCase().replace(/\s+/g, ' ');
  const terms = text.split(' ');
  const entries = Object.entries(markdownItems);
  const guides = entries
    .filter(([path, item]) => {
      const haystack =
        `${item.title} ${item.description || ''} ${item.keywords || ''} ${path}`.toLowerCase();
      return terms.every((term) => haystack.includes(term));
    })
    .sort(([, a], [, b]) => a.title.localeCompare(b.title))
    .map(([path, item]) => ({ path, item, href: path }));

  // Keep ordinary searches unchanged. A leading slash prioritizes actual commands over path fragments.
  if (!text.startsWith('/') && guides.length) return guides;
  const prefix = text.startsWith('/') ? text : `/${text}`;
  const commands: CommandMatch[] = [];
  for (const [path, item] of entries) {
    const match = matchCommand(path, item, prefix);
    if (match) commands.push(match);
  }
  if (!commands.length) return guides;
  return commands.sort(
    (a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title)
  );
}
