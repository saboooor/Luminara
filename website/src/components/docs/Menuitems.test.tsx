import { renderToString } from '@qwik.dev/core/server';
import { QwikRouterMockProvider } from '@qwik.dev/router';
import { expect, it } from 'vite-plus/test';
import { MenuItems } from './Menuitems';

it('opens only the active guide branch and connects each section button to its links', async () => {
  const homes = { text: 'Homes', href: '/docs/travel/homes/' };
  const items = [
    { text: 'Travel', items: [homes] },
    {
      text: 'Vehicles',
      items: [{ text: 'Planes', href: '/docs/vehicles/planes/' }],
    },
  ];
  const { html } = await renderToString(
    <QwikRouterMockProvider>
      <body>
        <MenuItems
          items={items}
          pathname={homes.href}
          markdownItems={{ [homes.href]: { title: homes.text } }}
        />
      </body>
    </QwikRouterMockProvider>
  );
  const buttons = html.match(/<button\b[^>]*>/g) ?? [];
  expect(buttons).toHaveLength(2);
  const panels = html.match(/<div\b[^>]*>/g) ?? [];
  for (const [i, button] of buttons.entries()) {
    expect(button).toContain(`aria-expanded="${i === 0}"`);
    expect(button).not.toContain('aria-haspopup="true"');
    const id = button.match(/aria-controls="([^"]+)"/)?.[1];
    const panel = panels.find((tag) => tag.includes(`id="${id}"`));
    expect(panel).toBeDefined();
    expect(panel?.includes(' inert')).toBe(i !== 0);
  }
  const current = html.match(/<a\b[^>]*aria-current="page"[^>]*>/g);
  expect(current).toHaveLength(1);
  expect(current?.[0]).toContain(`href="${homes.href}"`);
});
