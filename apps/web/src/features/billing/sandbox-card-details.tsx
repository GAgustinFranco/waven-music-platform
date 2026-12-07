'use client';

import { Check, Copy } from 'lucide-react';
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

interface SandboxCardDetailsProps {
  /** The values to list, in order; all of them by default. */
  fields?: readonly SandboxCardField[];
}

/** The public test card, with a button to copy each value. */
export function SandboxCardDetails({ fields = SANDBOX_CARD_FIELDS }: SandboxCardDetailsProps) {
  const g = useT().billing.guide;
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
    <div className="flex flex-col gap-2">
      <h3 id={`${id}-title`} className="text-sm font-semibold">
        {g.cardTitle}
      </h3>
      <dl
        aria-labelledby={`${id}-title`}
        className="border-border divide-border flex flex-col divide-y rounded-md border"
      >
        {fields.map((field) => (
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
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
