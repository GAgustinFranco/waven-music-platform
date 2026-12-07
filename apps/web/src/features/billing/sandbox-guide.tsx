'use client';

import { CreditCard } from 'lucide-react';
import { useId } from 'react';
import { useT } from '@/lib/i18n/i18n-provider';
import { SandboxCardDetails } from './sandbox-card-details';

interface SandboxGuideProps {
  /** The card form is embedded in Waven (`MP_PUBLIC_KEY` is set). */
  embedded: boolean;
  /** The card form is open and lists the test card itself, so the guide only keeps its steps. */
  paying?: boolean;
}

/**
 * Step-by-step guide for the one-time checkout: visitors pay without an account,
 * in the embedded card form (`embedded`) or as Checkout Pro guests, so each value
 * of the public test card can be copied.
 */
export function SandboxGuide({ embedded, paying = false }: SandboxGuideProps) {
  const t = useT();
  const g = t.billing.guide;
  const id = useId();

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="bg-surface border-border flex max-w-(--premium-cards) flex-col gap-5 rounded-lg border p-6"
    >
      <div className="flex flex-col gap-1">
        <h2 id={`${id}-title`} className="flex items-center gap-2 text-lg font-semibold">
          <CreditCard aria-hidden="true" className="text-brand-2 size-5" />
          {g.title}
        </h2>
        <p className="text-muted-foreground text-sm">{g.intro}</p>
      </div>

      <div className={paying ? undefined : 'grid gap-6 md:grid-cols-2'}>
        <ol className="flex flex-col gap-3 text-sm">
          {(embedded ? g.stepsCard : g.steps).map((step, index) => (
            <li key={step} className="flex gap-3">
              <span
                aria-hidden="true"
                className="bg-surface-2 text-foreground flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums"
              >
                {index + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>

        {paying ? null : <SandboxCardDetails />}
      </div>
    </section>
  );
}
