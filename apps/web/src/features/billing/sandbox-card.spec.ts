import { describe, expect, it, vi } from 'vitest';
import { copyText, copyValue, SANDBOX_CARD, SANDBOX_CARD_FIELDS } from './sandbox-card';

describe('copyValue', () => {
  it('drops the spaces from the card number', () => {
    expect(copyValue('number')).toBe('5031755734530604');
  });

  it('copies the other fields as shown', () => {
    for (const field of SANDBOX_CARD_FIELDS.filter((f) => f !== 'number')) {
      expect(copyValue(field)).toBe(SANDBOX_CARD[field]);
    }
  });
});

describe('copyText', () => {
  it('writes the text and resolves to true', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    await expect(copyText('123', { writeText })).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('123');
  });

  it('resolves to false when the browser refuses', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('NotAllowedError'));
    await expect(copyText('123', { writeText })).resolves.toBe(false);
  });

  it('resolves to false without a clipboard', async () => {
    await expect(copyText('123', null)).resolves.toBe(false);
  });
});
