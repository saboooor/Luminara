import {
  component$,
  useSignal,
  $,
  useVisibleTask$,
  useOnDocument,
  useOnWindow,
  type Signal,
} from '@qwik.dev/core';
import { type ContentMenu, Link, useLocation } from '@qwik.dev/router';
import { useMarkdownItems } from '~/routes/docs/layout';
import { buildMenu, searchGuides } from '.';
import { MenuItems } from './Menuitems';
import { revealCurrentGuide } from './guide-scroll';
import Book from 'lucide-icons-qwik/icons/Book';
import Search from 'lucide-icons-qwik/icons/Search';

export const DocsSidebar = component$<{ sideMenuOpen: Signal<boolean> }>(
  ({ sideMenuOpen }) => {
    const location = useLocation();
    const links = useSignal<HTMLDivElement>();
    const markdownItems = useMarkdownItems();
    const menuItems = buildMenu(markdownItems.value);
    const query = useSignal('');
    const pathname = `${location.url.pathname.replace(/\/$/, '')}/`;
    const searching = query.value.trim().length > 0;
    const results = searching
      ? searchGuides(markdownItems.value, query.value)
      : [];

    const saveScrollPosition = $(() => {
      sideMenuOpen.value = false;
      const list = links.value;
      if (!list || query.value.trim() || list.scrollHeight <= list.clientHeight)
        return;
      try {
        sessionStorage.setItem('docs-sidebar', String(list.scrollTop));
      } catch {
        // Storage can be unavailable in private browsing.
      }
    });

    // oxlint-disable-next-line qwik/no-use-visible-task
    useVisibleTask$(({ track, cleanup }) => {
      track(() => location.url.pathname);
      const search = track(() => query.value.trim());
      const list = links.value;
      if (!list) return;
      if (search) {
        list.scrollTo({ top: 0, behavior: 'instant' });
        return;
      }
      let saved: string | null = null;
      try {
        saved = sessionStorage.getItem('docs-sidebar');
      } catch {
        // Current page visibility does not depend on storage.
      }
      const observer = new ResizeObserver(() => {
        revealCurrentGuide(list, saved);
        saved = null;
      });
      observer.observe(list);
      cleanup(() => observer.disconnect());
    });

    useOnWindow(
      'resize',
      $(() => {
        if (window.innerWidth >= 1024) sideMenuOpen.value = false;
      })
    );
    useOnDocument(
      ['pointerdown', 'focusin'],
      $((event) => {
        if (
          sideMenuOpen.value &&
          event.target instanceof Element &&
          !event.target.closest('#docs-sidebar, #docs-menu-toggle')
        ) {
          sideMenuOpen.value = false;
        }
      })
    );
    useOnDocument(
      'keydown',
      $((event) => {
        if (event.key === 'Escape' && sideMenuOpen.value) {
          sideMenuOpen.value = false;
          document.getElementById('docs-menu-toggle')?.focus();
        }
      })
    );

    return (
      <aside class="lg:lum-card lg:lum-grad-bg-gray-900/50 fixed top-(--docs-menu-top) left-4 z-40 max-w-[calc(100vw-2rem)] px-0 pt-0 pb-0 lg:top-24 lg:bottom-(--docs-sidebar-bottom) lg:left-12 lg:w-(--docs-sidebar-width) lg:px-4 lg:backdrop-blur-lg">
        <div
          id="docs-sidebar"
          class="relative flex min-h-0 flex-col lg:h-full lg:gap-4"
        >
          <div class="hidden items-center gap-3 border-b border-gray-700 px-2 pb-3 lg:flex">
            <Book />
            <h5 class="flex-1">Documentation</h5>
          </div>
          <div
            id="docs-menu-panel"
            class={{
              'lum-card lum-grad-bg-gray-900/50 lg:lum-bg-transparent absolute top-full left-0 mt-0 flex max-h-[calc(100dvh-var(--docs-menu-top)-4rem)] w-72 max-w-[calc(100vw-2rem)] gap-3 overflow-y-auto p-4 backdrop-blur-lg transition-[opacity,translate] lg:static lg:mt-0 lg:max-h-none lg:min-h-0 lg:w-full lg:max-w-full lg:flex-1 lg:overflow-visible lg:rounded-none lg:border-0 lg:bg-none lg:p-0 lg:backdrop-blur-none': true,
              'pointer-events-none invisible -translate-y-2 opacity-0 lg:pointer-events-auto lg:visible lg:translate-y-0 lg:opacity-100':
                !sideMenuOpen.value,
            }}
          >
            <div class="flex items-center gap-3">
              <Search size={24} />
              <input
                id="docs-guide-search"
                type="search"
                aria-label="Search player guides"
                placeholder="Guides or /commands"
                bind:value={query}
                aria-controls={searching ? 'docs-search-results' : undefined}
                class="lum-input lum-btn-p-1 min-w-0 flex-1 lg:text-sm!"
              />
            </div>

            <div
              ref={links}
              id="docs-guide-list"
              class="lg:min-h-0 lg:overflow-y-auto"
            >
              {searching ? (
                <div id="docs-search-results" class="flex flex-col gap-2">
                  <p role="status" class="text-sm text-gray-400">
                    {results.length
                      ? `${results.length} ${results.length === 1 ? 'guide' : 'guides'} found`
                      : 'No guides found. Try travel, fishing, or /sethome.'}
                  </p>
                  {results.map(({ path, item, href, command }) => (
                    <Link
                      key={href}
                      href={href}
                      onClick$={saveScrollPosition}
                      class="lum-btn lum-bg-transparent flex-col items-start text-left wrap-anywhere whitespace-normal"
                      aria-current={path === pathname ? 'page' : undefined}
                    >
                      <span>{item.title}</span>
                      {command ? (
                        <code class="text-lum-accent text-xs">{command}</code>
                      ) : (
                        <span class="text-xs text-gray-400">
                          {item.description}
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
              ) : menuItems.length > 0 ? (
                <MenuItems
                  key={pathname}
                  items={menuItems}
                  pathname={pathname}
                  markdownItems={markdownItems.value}
                  onClick$={saveScrollPosition}
                />
              ) : (
                <div class="py-4 text-center">
                  <p>No documentation found</p>
                  <p class="mt-2 text-sm">
                    Add markdown files to your docs directory
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </aside>
    );
  }
);

export function createBreadcrumbs(
  menu: ContentMenu | undefined,
  pathname: string
) {
  if (!menu?.items) return [];

  function findPath(
    items: ContentMenu[],
    path: ContentMenu[] = []
  ): ContentMenu[] | null {
    for (const item of items) {
      if (item.href === pathname) {
        return [...path, item];
      }

      if (item.items?.length) {
        const result = findPath(item.items, [...path, item]);

        if (result) return result;
      }
    }

    return null;
  }

  const result = findPath(menu.items);
  return result || [];
}
