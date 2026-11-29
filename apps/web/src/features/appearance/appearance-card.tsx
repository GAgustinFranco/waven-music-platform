'use client';

import { Check, Gem, Lock } from 'lucide-react';
import Link from 'next/link';
import { useId } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useUpdateMe } from '@/features/profile/use-update-me';
import type { Me } from '@/lib/api/client';
import { BACKDROP_OPTIONS, type Backdrop, type Theme, THEME_OPTIONS } from '@/lib/theme';
import { useT } from '@/lib/i18n/i18n-provider';

const CARD =
  'bg-surface flex flex-col gap-5 rounded-lg p-5 sm:p-6 lg:col-span-2 border border-transparent transition-[border-color,box-shadow] duration-200 ease-standard hover:border-foreground/12 hover:shadow-lg hover:shadow-black/30 focus-within:border-foreground/12';

/**
 * Theme and backdrop picker (Premium). Each preview is a small mock of the app
 * under its own `data-theme`, so it shows the real tokens. Free users see the
 * themes locked and a link to Premium; saving is instant.
 */
export function AppearanceCard({ me }: { me: Me }) {
  const t = useT();
  const id = useId();
  const premium = me.plan === 'premium';
  const update = useUpdateMe();
  const current = me.appearance;

  const save = (changes: { theme?: Theme; backdrop?: Backdrop }) => {
    update.mutate(changes, {
      onError: () => toast.error(t.appearance.saveError),
    });
  };

  return (
    <section aria-labelledby={`${id}-title`} className={CARD}>
      <div className="flex flex-wrap items-center gap-3">
        <h2 id={`${id}-title`} className="text-xl font-semibold">
          {t.appearance.title}
        </h2>
        <span className="bg-brand/15 text-brand inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold">
          <Gem aria-hidden="true" className="size-3.5" />
          Premium
        </span>
      </div>
      <p className="text-muted-foreground max-w-2xl text-sm">
        {t.appearance.description}
        {premium ? null : ` ${t.appearance.freeNote}`}
      </p>

      <div
        role="radiogroup"
        aria-labelledby={`${id}-title`}
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        {THEME_OPTIONS.map((option) => {
          const selected = current.theme === option.id;
          const locked = !premium && option.id !== 'violet';
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-disabled={locked || undefined}
              disabled={update.isPending}
              onClick={() => (locked || selected ? undefined : save({ theme: option.id }))}
              className={
                selected
                  ? 'border-brand flex flex-col gap-2 rounded-md border-2 p-2 text-left'
                  : 'border-border hover:border-input flex flex-col gap-2 rounded-md border-2 p-2 text-left'
              }
            >
              <ThemePreview theme={option.id} backdrop={current.backdrop} />
              <span className="flex items-start justify-between gap-2">
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-semibold">{option.name}</span>
                  <span className="text-muted-foreground truncate text-xs">
                    {t.appearance.themeNotes[option.id]}
                  </span>
                </span>
                {selected ? (
                  <Check aria-hidden="true" className="text-brand size-4 shrink-0" />
                ) : locked ? (
                  <Lock aria-hidden="true" className="text-muted-foreground size-4 shrink-0" />
                ) : null}
              </span>
              {locked ? <span className="sr-only">{t.appearance.premiumOnly}</span> : null}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2">
        <p id={`${id}-backdrop`} className="text-sm font-semibold">
          {t.appearance.backdrop}
        </p>
        <div role="radiogroup" aria-labelledby={`${id}-backdrop`} className="flex flex-wrap gap-2">
          {BACKDROP_OPTIONS.map((option) => {
            const selected = current.backdrop === option.id;
            const locked = !premium && option.id !== 'solid';
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-disabled={locked || undefined}
                disabled={update.isPending}
                onClick={() => (locked || selected ? undefined : save({ backdrop: option.id }))}
                className={
                  selected
                    ? 'bg-brand text-primary-foreground inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold'
                    : 'border-input hover:bg-foreground/8 hover:border-foreground/40 inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold'
                }
              >
                {locked ? <Lock aria-hidden="true" className="size-3.5" /> : null}
                {t.appearance.backdrops[option.id]}
              </button>
            );
          })}
        </div>
      </div>

      {premium ? null : (
        <div className="bg-surface-2 flex flex-col gap-3 rounded-md p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">{t.appearance.upsell}</p>
          <Button
            asChild
            className="bg-brand text-primary-foreground hover:bg-brand-hover shrink-0"
          >
            <Link href="/premium">
              <Gem aria-hidden="true" />
              {t.library.seePremium}
            </Link>
          </Button>
        </div>
      )}
    </section>
  );
}

/** A tiny mock of the app drawn with the theme's own tokens. */
const PREVIEW_BACKDROP: Record<Backdrop, string> = {
  solid: '',
  glow: 'theme-glow',
  ambient: 'theme-ambient',
};

function ThemePreview({ theme, backdrop }: { theme: Theme; backdrop: Backdrop }) {
  return (
    <span
      aria-hidden="true"
      data-theme={theme}
      className={`${PREVIEW_BACKDROP[backdrop]} bg-background flex h-20 overflow-hidden rounded-sm`}
    >
      <span className="bg-surface w-5" />
      <span className="flex flex-1 flex-col gap-1.5 p-2">
        <span className="flex gap-1">
          <span className="bg-brand size-4 rounded-xs" />
          <span className="bg-brand-2 size-4 rounded-xs" />
          <span className="bg-elevated size-4 rounded-xs" />
        </span>
        <span className="bg-surface-2 h-1.5 w-3/4 rounded-full" />
        <span className="mt-auto flex items-center gap-1.5">
          <span className="bg-brand size-2.5 rounded-full" />
          <span className="bg-surface-2 h-1 flex-1 overflow-hidden rounded-full">
            <span className="bg-brand block h-full w-2/5" />
          </span>
        </span>
      </span>
    </span>
  );
}
