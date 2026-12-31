import {
  component$,
  useSignal,
  useStore,
  useTask$,
  useVisibleTask$,
} from '@qwik.dev/core';
import { type DocumentHead } from '@qwik.dev/router';

import Why from '~/components/sections/Why';
import Features from '~/components/sections/Features';

import Logo from '~/images/logo.png?jsx';
import Loader2 from 'lucide-icons-qwik/icons/Loader2';
import SiDiscord from 'simple-icons-qwik/icons/SiDiscord';
import { Purpur } from '@luminescent/icons-qwik';

import {
  copyServerAddress,
  loadCommunityStatus,
  serverAddress,
  type CommunityStatus,
} from '~/components/home/community';
import { startHomeMotion } from '~/components/home/homeMotion';

export default component$(() => {
  const status = useStore<CommunityStatus>({ server: null, discord: null });
  const address = useSignal<HTMLElement>();
  const feedback = useSignal('');
  const copying = useSignal(false);
  const canvas = useSignal<HTMLCanvasElement>();
  const hero = useSignal<HTMLDivElement>();

  // oxlint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(({ cleanup }) => {
    cleanup(loadCommunityStatus(status));
    if (canvas.value && hero.value)
      cleanup(startHomeMotion(canvas.value, hero.value));
  });

  useTask$(({ track, cleanup }) => {
    if (!track(() => feedback.value)) return;
    const timer = setTimeout(() => {
      feedback.value = '';
    }, 4000);
    cleanup(() => clearTimeout(timer));
  });

  return (
    <>
      <canvas
        id="particles"
        ref={canvas}
        aria-hidden="true"
        class="fixed top-0 -z-10 h-lvh w-full overflow-hidden brightness-50"
      />
      <section class="relative flex min-h-svh flex-col items-center justify-center gap-32 overflow-hidden">
        <div
          id="hero"
          ref={hero}
          class="flex w-full max-w-5xl flex-col items-center justify-center px-20 pt-18 text-gray-100 md:flex-row md:justify-between md:gap-5 xl:max-w-6xl 2xl:max-w-7xl"
        >
          <div class="relative flex flex-col gap-2 xl:gap-4">
            <div
              class={{
                'relative mr-auto': true,
              }}
            >
              <h1
                class={{
                  'relative flex items-center bg-clip-text text-7xl font-extrabold text-transparent drop-shadow-lg xl:text-8xl': true,
                  'animate-in fade-in motion-safe:slide-in-from-top-16 motion-safe:anim-duration-600': true,
                }}
              >
                <Logo class="h-auto w-full max-w-[496px] object-contain" />
              </h1>
            </div>
            <div
              class={{
                'relative mr-auto': true,
              }}
            >
              <h2 class="animate-in fade-in motion-safe:slide-in-from-top-16 motion-safe:anim-duration-800 text-xl! font-bold drop-shadow-md md:text-2xl! xl:text-3xl!">
                Minecraft with enhanced features, world-generation, and a
                friendly community.
              </h2>
            </div>
          </div>
          <div class="mt-8 flex flex-col gap-2">
            <button
              type="button"
              title="Copy server address"
              aria-label={`Copy server address ${serverAddress}`}
              aria-busy={copying.value}
              onClick$={async () => {
                if (copying.value) return;
                copying.value = true;
                feedback.value = '';
                try {
                  feedback.value = await copyServerAddress(address.value);
                } finally {
                  copying.value = false;
                }
              }}
              class="lum-btn xl:lum-btn-p-4 lum-grad-bg-lum-accent/20 hover:lum-bg-lum-accent animate-in fade-in motion-safe:slide-in-from-top-16 motion-safe:anim-duration-800 text-lg backdrop-blur-sm"
            >
              <Purpur size={36} />
              <span class="flex flex-col gap-1 text-left">
                <span class="flex items-center gap-2 font-bold">
                  ip:{' '}
                  <span ref={address} class="select-all">
                    {serverAddress}
                  </span>
                </span>
                <span class="flex items-center gap-1 text-sm">
                  {!feedback.value &&
                    !copying.value &&
                    status.server === null && (
                      <Loader2
                        size={16}
                        aria-hidden="true"
                        class="motion-safe:animate-spin"
                      />
                    )}
                  {feedback.value ||
                    (copying.value
                      ? 'Copying…'
                      : (status.server ?? 'Click to copy IP'))}
                </span>
              </span>
            </button>
            <span class="sr-only" role="status" aria-live="polite">
              {feedback.value || status.server}
            </span>
            <a
              href="https://discord.luminaramc.org"
              class="lum-btn xl:lum-btn-p-4 lum-grad-bg-indigo-500/20 hover:lum-bg-indigo-300 animate-in fade-in motion-safe:slide-in-from-top-16 motion-safe:anim-duration-600 fill-current text-lg backdrop-blur-sm"
            >
              <SiDiscord size={36} />
              <span class="flex flex-col gap-1 text-left">
                <span class="flex items-center gap-2 font-bold">discord</span>
                <span class="flex items-center gap-1 text-sm">
                  {status.discord === null && (
                    <Loader2
                      size={16}
                      aria-hidden="true"
                      class="motion-safe:animate-spin"
                    />
                  )}
                  {status.discord ?? 'Checking status…'}
                </span>
              </span>
            </a>
          </div>
        </div>
      </section>
      <div class="bg-bg/40 mask-[linear-gradient(to_bottom,transparent_0px,black_8rem,black_100%)] pt-32 backdrop-blur-xl">
        <Why />
        <Features />
      </div>
    </>
  );
});

export const head: DocumentHead = {
  title: 'Home',
  meta: [
    {
      name: 'description',
      content:
        'Formerly known as Nether Depths, Luminara SMP is a Minecraft server with a focus on community and player experience.',
    },
    {
      name: 'og:description',
      content:
        'Formerly known as Nether Depths, Luminara SMP is a Minecraft server with a focus on community and player experience.',
    },
  ],
};
