import { expect, test } from '@playwright/test';
import { listenerEmail, seededCatalog } from './fixtures';

test('a visitor without a session lands on the sign-in page', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('a visitor reads the privacy policy from the sign-in page', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('link', { name: 'Privacy policy' }).click();

  await expect(page).toHaveURL(/\/privacy$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Privacy policy' })).toBeVisible();
});

test('a listener signs in, plays a track and saves it to Liked Songs', async ({ page }) => {
  const catalog = seededCatalog();

  // Signs in through the web proxy, like the Google callback, so the cookies are first-party.
  const login = await page.request.post('/api/auth/test-login', {
    data: { email: listenerEmail(), displayName: 'E2E Listener' },
  });
  expect(login.ok()).toBe(true);

  await page.goto(`/albums/${catalog.albumId}`);
  await expect(page.getByRole('heading', { level: 1, name: catalog.albumTitle })).toBeVisible();

  await page.getByRole('button', { name: `Play ${catalog.trackTitle}` }).click();

  const player = page.getByRole('region', { name: 'Player' });
  await expect(player.getByText(catalog.trackTitle)).toBeVisible();
  await expect(player.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
  // The audio really streams: the playback position moves forward.
  const seek = player.getByRole('slider', { name: 'Seek' });
  await expect
    .poll(async () => Number(await seek.getAttribute('aria-valuenow')))
    .toBeGreaterThan(0);

  await page
    .getByRole('button', { name: `Save ${catalog.trackTitle} to Liked Songs` })
    .first()
    .click();
  await page.goto('/favorites');
  await expect(page.getByRole('main').getByText(catalog.trackTitle)).toBeVisible();
});
