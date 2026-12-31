import { component$, useSignal, useVisibleTask$ } from '@qwik.dev/core';
import { trackOutline } from './outline';
import { useContent, useLocation, useDocumentHead } from '@qwik.dev/router';
import AlertCircle from 'lucide-icons-qwik/icons/AlertCircle';
import Edit from 'lucide-icons-qwik/icons/Edit';
import Clock from 'lucide-icons-qwik/icons/Clock';
import User from 'lucide-icons-qwik/icons/User';

const makeEditPageUrl = (url: string): string => {
  const segments = url.split('/').filter((part) => part !== '');
  if (segments[0] !== 'docs') {
    return url;
  }

  return segments.join('/');
};

const formatDate = (dateStr?: string): string => {
  if (!dateStr) return 'Unknown';

  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return 'Unknown';
  }
};

export const OnThisPage = component$(({ readOnly }: { readOnly?: boolean }) => {
  const { headings } = useContent();
  const contentHeadings = headings?.filter((h) => h.level <= 3) || [];
  const { frontmatter, meta } = useDocumentHead();
  const created = formatDate(frontmatter.date_created as string | undefined);
  const updated = formatDate(frontmatter.last_updated as string | undefined);
  const author = meta.find((m) => m.name === 'author')?.content;
  const { url } = useLocation();

  const githubEditRoute = makeEditPageUrl(url.pathname);

  const editUrl = `https://github.com/saboooor/Luminara/tree/master/website/src/routes/${githubEditRoute}`;

  const ids = contentHeadings.map((h) => h.id);
  const activeId = useSignal(ids[0]);
  // oxlint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(() =>
    trackOutline(ids, (id) => {
      activeId.value = id;
    })
  );

  return (
    <aside
      aria-label="Page information"
      class="lum-card lum-grad-bg-gray-900/50 markdown fixed top-24 right-12 bottom-[var(--docs-sidebar-bottom,6rem)] z-[40] hidden w-[var(--docs-sidebar-width,16.67%)] overflow-y-auto px-0 pt-0 pb-0 backdrop-blur-lg sm:px-6 xl:flex"
    >
      {contentHeadings.length > 0 ? (
        <>
          <h6 class="border-b border-b-gray-700 py-3">On this page</h6>
          <div class="relative flex shrink-0 flex-col gap-2">
            {contentHeadings.map((h) => (
              <a
                key={h.id}
                href={`#${h.id}`}
                onClick$={(event) => {
                  // A link near the end can change the URL without a scroll or hashchange event.
                  if (
                    !event.metaKey &&
                    !event.ctrlKey &&
                    !event.shiftKey &&
                    !event.altKey
                  ) {
                    activeId.value = h.id;
                  }
                }}
                aria-current={activeId.value === h.id ? 'location' : undefined}
                class={{
                  'lum-btn lum-bg-transparent text-left text-ellipsis whitespace-normal': true,
                  'text-lum-accent!': activeId.value === h.id,
                  'text-xl font-bold': h.level == 1,
                  'text-lg font-medium': h.level == 2,
                  'text-base font-normal': h.level == 3,
                  'lum-btn-p-1': true,
                }}
              >
                {h.text}
              </a>
            ))}
          </div>
        </>
      ) : null}

      {!readOnly && (
        <>
          <h6 class="border-b border-b-gray-700 py-3">More</h6>
          <div class="flex flex-col gap-2">
            <a
              class="lum-btn lum-bg-transparent text-ellipsis"
              href={editUrl}
              rel="noopener"
              target="_blank"
            >
              <Edit size={20} />
              <span>Edit this Page</span>
            </a>
            <a
              class="lum-btn lum-bg-transparent text-ellipsis"
              href="https://github.com/saboooor/Luminara/issues/new/choose"
              rel="noopener"
              target="_blank"
            >
              <AlertCircle size={20} />
              <span>Create an issue</span>
            </a>
            {author && (
              <div class="lum-btn lum-bg-transparent hover:lum-bg-transparent text-lum-text-secondary text-ellipsis">
                <User size={20} />
                <span>Created by: {author}</span>
              </div>
            )}
            {created !== 'Unknown' && (
              <div class="lum-btn lum-bg-transparent hover:lum-bg-transparent text-lum-text-secondary text-ellipsis">
                <Clock size={20} />
                <span>
                  Created:
                  <br />
                  {created}
                </span>
              </div>
            )}
          </div>
        </>
      )}
      {updated !== 'Unknown' && updated !== created && (
        <div class="lum-btn lum-bg-transparent hover:lum-bg-transparent text-lum-text-secondary text-left text-ellipsis">
          <Clock size={20} />
          <span>
            Last Updated:
            <br />
            {updated}
          </span>
        </div>
      )}
    </aside>
  );
});
