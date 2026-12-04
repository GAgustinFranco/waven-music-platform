'use client';

import { Check, Copy, CreditCard } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n/i18n-provider';
import {
  copyText,
  copyValue,
  SANDBOX_CARD,
  SANDBOX_CARD_FIELDS,
  type SandboxCardField,
} from './sandbox-card';

/** How long a copy button shows its check mark. */
const COPIED_MS = 2000;

/**
 * Step-by-step guide for the one-time checkout (Checkout Pro): visitors pay as
 * Mercado Pago guests with the public test card, so each value can be copied.
 */
export function SandboxGuide() {
  const t = useT();
  const g = t.billing.guide;
  const id = useId();
  const [copied, setCopied] = useState<SandboxCardField | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy(field: SandboxCardField) {
    const ok = await copyText(copyValue(field));
    clearTimeout(timer.current);
    setCopied(ok ? field : null);
    setAnnouncement(ok ? g.copied[field] : g.copyFailed);
    timer.current = setTimeout(() => {
      setCopied(null);
      setAnnouncement('');
    }, COPIED_MS);
  }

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

      <div className="grid gap-6 md:grid-cols-2">
        <ol className="flex flex-col gap-3 text-sm">
          {g.steps.map((step, index) => (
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

        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold">{g.cardTitle}</h3>
          <dl className="border-border divide-border flex flex-col divide-y rounded-md border">
            {SANDBOX_CARD_FIELDS.map((field) => (
              <div key={field} className="flex items-center gap-3 py-1 pr-1 pl-3">
                <dt className="text-muted-foreground min-w-0 flex-1 text-sm">{g.fields[field]}</dt>
                <dd className="font-mono text-sm whitespace-nowrap tabular-nums">
                  {field === 'document' ? `DNI ${SANDBOX_CARD[field]}` : SANDBOX_CARD[field]}
                </dd>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={g.copy[field]}
                  onClick={() => void copy(field)}
                >
                  {copied === field ? (
                    <Check aria-hidden="true" className="text-success" />
                  ) : (
                    <Copy aria-hidden="true" />
                  )}
                </Button>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </section>
  );
}
