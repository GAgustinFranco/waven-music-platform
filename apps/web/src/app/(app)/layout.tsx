import { AudioLines } from 'lucide-react';
import Link from 'next/link';
import { ViewTransition } from 'react';
import { AppScrollArea } from '@/components/layout/app-scroll-area';
import { BottomNav } from '@/components/layout/bottom-nav';
import { MiniPlayer } from '@/components/player/mini-player';
import { PlayerAnnouncer } from '@/components/player/player-announcer';
import { PlayerBar } from '@/components/player/player-bar';
import { Sidebar } from '@/components/layout/sidebar';
import { UserMenu } from '@/components/layout/user-menu';
import { AppearanceSync } from '@/features/appearance/appearance-sync';
import { PaletteHost } from '@/features/command-palette/palette-host';
import { PaletteTrigger } from '@/features/command-palette/palette-trigger';
import { SessionGate } from '@/features/auth/session-gate';
import { LibraryProvider } from '@/features/library/library-provider';
import { NotificationBell } from '@/features/notifications/notification-bell';
import { PlayerEngine } from '@/features/player/player-engine';
import { SkipLink } from '@/components/layout/skip-link';

/**
 * App shell (ARCHITECTURE §7): sidebar + scrolling content + player bar on
 * tablet/desktop; content + mini player + bottom navigation on mobile. Only the
 * content scrolls.
 */
export default function AppLayout({ children }: LayoutProps<'/'>) {
  return (
    <LibraryProvider>
      <div className="md:grid-cols-[var(--spacing-sidebar-collapsed)_minmax(0,1fr)] lg:grid-cols-[var(--spacing-sidebar)_minmax(0,1fr)] flex h-dvh flex-col overflow-hidden md:grid md:grid-rows-[minmax(0,1fr)_auto]">
        <SkipLink />

        <Sidebar />

        <AppScrollArea className="relative flex min-h-0 flex-1 flex-col overflow-y-auto">
          {/* Phones: logo left, actions right. Tablet up: the search field is centered between two equal columns. */}
          <header className="bg-scrim px-gutter lg:px-gutter-lg sticky top-0 z-40 flex h-16 shrink-0 items-center gap-2 backdrop-blur-md md:grid md:grid-cols-[1fr_minmax(0,32rem)_1fr] md:gap-4">
            <Link
              href="/"
              className="in-data-compact-bar:invisible mr-auto flex items-center gap-2 rounded-md text-lg font-semibold tracking-tight md:hidden"
            >
              <AudioLines aria-hidden="true" className="text-brand size-6" />
              Waven
            </Link>
            <PaletteTrigger className="md:col-start-2" />
            <div className="flex items-center gap-2 md:col-start-3 md:justify-self-end">
              <NotificationBell />
              <UserMenu />
            </div>
          </header>
          {/* Pages render their own header and sections; -mt-16 lets gradients reach the top. */}
          {/* Route changes crossfade the content only; named covers morph on their own. */}
          <ViewTransition update="page-fade" default="none">
            <main id="main" tabIndex={-1} className="-mt-16 flex flex-1 flex-col pb-8 outline-none">
              <SessionGate>{children}</SessionGate>
            </main>
          </ViewTransition>
        </AppScrollArea>

        <PlayerBar />
        <MiniPlayer />
        <BottomNav />
        <PlayerEngine />
        <PlayerAnnouncer />
        <AppearanceSync />
        <PaletteHost />
      </div>
    </LibraryProvider>
  );
}
