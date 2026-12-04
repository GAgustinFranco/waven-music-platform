/**
 * Mercado Pago's public test card for Argentina. These are published sandbox
 * values, not secrets: the cardholder name `APRO` makes the payment approved.
 */
export const SANDBOX_CARD_FIELDS = ['number', 'cvv', 'expiry', 'name', 'document'] as const;

export type SandboxCardField = (typeof SANDBOX_CARD_FIELDS)[number];

export const SANDBOX_CARD: Record<SandboxCardField, string> = {
  number: '5031 7557 3453 0604',
  cvv: '123',
  expiry: '11/30',
  name: 'APRO',
  document: '12345678',
};

/** What the copy button puts on the clipboard: the card number without its spaces. */
export function copyValue(field: SandboxCardField): string {
  return field === 'number' ? SANDBOX_CARD.number.replaceAll(' ', '') : SANDBOX_CARD[field];
}

interface ClipboardWriter {
  writeText(text: string): Promise<void>;
}

/** Copies `text` and resolves to whether it worked; a missing or blocked clipboard is `false`. */
export async function copyText(
  text: string,
  clipboard: ClipboardWriter | null | undefined = globalThis.navigator?.clipboard,
): Promise<boolean> {
  if (!clipboard) {
    return false;
  }
  try {
    await clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
