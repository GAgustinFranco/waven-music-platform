'use client';

import { useEffect, useState } from 'react';
import { playerStore } from '@/stores/player.store';
import { useT } from '@/lib/i18n/i18n-provider';

/**
 * Speaks mode changes for screen readers, since the keyboard shortcuts
 * (M, S, R) change them without moving focus to the buttons.
 */
export function PlayerAnnouncer() {
  const t = useT();
  const [message, setMessage] = useState('');

  useEffect(
    () =>
      playerStore.subscribe((state, prev) => {
        // Restoring the saved state on load changes everything at once: stay quiet.
        if (state.tracks !== prev.tracks && state.playbackKey === prev.playbackKey) {
          return;
        }
        if (state.shuffle !== prev.shuffle) {
          setMessage(state.shuffle ? t.player.shuffleOn : t.player.shuffleOff);
        } else if (state.repeat !== prev.repeat) {
          setMessage(t.player.repeatMessage[state.repeat]);
        } else if (state.muted !== prev.muted) {
          setMessage(state.muted ? t.player.muted : t.player.unmuted);
        }
      }),
    [t],
  );

  return (
    <p role="status" aria-live="polite" className="sr-only">
      {message}
    </p>
  );
}
