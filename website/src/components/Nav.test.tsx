import { renderToString } from '@qwik.dev/core/server';
import { QwikRouterMockProvider } from '@qwik.dev/router';
import { expect, it } from 'vite-plus/test';
import Nav from './Nav';

it('labels the home link and keeps both resource menus out of the tab order until opened', async () => {
  const { html } = await renderToString(
    <QwikRouterMockProvider>
      <body>
        <Nav />
      </body>
    </QwikRouterMockProvider>
  );
  expect(html.includes('aria-label="Luminara home"')).toBe(true);
  for (const id of ['nav-resources', 'nav-more']) {
    const button = html.match(
      new RegExp(`<button[^>]*id="${id}-dropdown"[^>]*>`)
    )?.[0];
    expect(button).toContain('aria-expanded="false"');
    const target = button?.match(/aria-controls="([^"]+)"/)?.[1];
    expect(target).toBeTruthy();
    const panel = html
      .match(/<div\b[^>]*>/g)
      ?.find((tag) => tag.includes(`id="${target}"`));
    expect(panel).toMatch(/\binert\b/);
  }
});
