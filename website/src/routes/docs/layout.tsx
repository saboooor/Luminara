import {
  docsVisibleTo,
  type DocsAudience,
} from '~/components/docs/docs-audience';
import { component$, Slot, useSignal, useVisibleTask$ } from '@qwik.dev/core';
import {
  type ContentHeading,
  routeLoader$,
  useDocumentHead,
  useLocation,
} from '@qwik.dev/router';
import { Breadcrumbs } from '~/components/docs/Breadcrumbs';
import { DocsSidebar } from '~/components/docs/SideBar';
import Contributors from '~/components/docs/Contributors';
import { OnThisPage } from '~/components/docs/ThisPage';

import {
  type MarkdownItems,
  type GuideMetadata,
} from '~/components/docs/types';
export type { MarkdownItems } from '~/components/docs/types';

type GuideModule = {
  frontmatter?: GuideMetadata & { commandSections?: Record<string, number> };
  headings?: ContentHeading[];
};

export const getMarkdownItems = async (audience: DocsAudience = 'website') => {
  const rawData = await Promise.all(
    Object.entries(
      import.meta.glob<GuideModule>('/src/routes/docs/**/*.{md,mdx}')
    ).map(async ([k, v]) => {
      return [
        k
          .replace('/src/routes', '')
          .replace('index.mdx', '')
          .replace('index.md', ''),
        await v(),
      ] as const;
    })
  );

  const markdownItems: MarkdownItems = {};
  rawData.forEach(([k, v]) => {
    // skip marksdown cheatsheet and extras
    if (k.includes('extras')) return;
    if (v.frontmatter && docsVisibleTo(v.frontmatter.audience, audience)) {
      markdownItems[k] = {
        title: v.frontmatter.title,
        audience: v.frontmatter.audience,
        icon: v.frontmatter.icon,
        extra_buttons: v.frontmatter.extra_buttons,
        description: v.frontmatter.description,
        keywords: v.frontmatter.keywords,
        contributors: v.frontmatter.contributors,
        date_created: v.frontmatter.date_created,
        last_updated: v.frontmatter.last_updated,
      };
      if (audience === 'website' && v.frontmatter.commandSections) {
        markdownItems[k].commands = Object.fromEntries(
          Object.entries(v.frontmatter.commandSections).map(([example, i]) => [
            example,
            v.headings?.[i]?.id ?? '',
          ])
        );
      }
    }
  });
  return markdownItems;
};

export const useMarkdownItems = routeLoader$(async ({ url, error }) => {
  const metadata = await getMarkdownItems();
  const path = `${url.pathname.replace(/\/$/, '')}/`;
  if (!metadata[path]) {
    const gameMetadata = await getMarkdownItems('minecraft');
    if (gameMetadata[path]?.audience === 'minecraft')
      throw error(404, 'Guide not available on the website');
  }
  return metadata;
});

export default component$(() => {
  const sideMenuOpen = useSignal(false);
  const layout = useSignal<HTMLDivElement>();
  // Long breadcrumbs wrap on phones. Keep both search and heading targets below them.
  // oxlint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(({ cleanup }) => {
    const root = layout.value;
    const nav = root?.querySelector('nav');
    if (!root || !nav) return;
    const update = () => {
      root.style.setProperty(
        '--docs-nav-bottom',
        `${nav.getBoundingClientRect().bottom}px`
      );
    };
    const observer = new ResizeObserver(update);
    observer.observe(nav);
    update();
    cleanup(() => observer.disconnect());
  });
  // The document head updates with the new article, before the router scrolls to a fragment.
  const { title } = useDocumentHead();
  const { url } = useLocation();
  const currentPath = `${url.pathname.replace(/\/$/, '')}/`;
  return (
    <div
      ref={layout}
      style={{
        '--docs-sidebar-width': 'max(16rem, calc(100% / 6))',
        '--docs-sidebar-bottom': 'clamp(1rem, 100dvh - 24rem, 6rem)',
        '--docs-inset': 'calc(var(--docs-sidebar-width) + 3rem)',
        '--docs-menu-top':
          'max(10rem, calc(var(--docs-nav-bottom, 0px) + 0.5rem))',
        '--docs-content-top': 'calc(var(--docs-menu-top) + 1rem)',
      }}
      class="min-h-dvh lg:pl-(--docs-inset) xl:pr-(--docs-inset)"
    >
      <DocsSidebar sideMenuOpen={sideMenuOpen} />
      <Breadcrumbs sideMenuOpen={sideMenuOpen} />
      <main class="markdown mx-auto w-full max-w-4xl min-w-0 px-4 pt-(--docs-content-top) pb-24 sm:px-6">
        <article class="docs-content min-w-0 wrap-break-word [&_:is(h1,h2,h3)]:scroll-mt-(--docs-content-top)! [&_pre]:max-w-full [&_pre]:overflow-x-auto">
          <h1 class="border-b border-gray-700 pb-4 text-center font-bold">
            {title || 'Docs'}
          </h1>
          <Slot />
          <Contributors />
        </article>
      </main>
      <OnThisPage key={currentPath} />
    </div>
  );
});
