import { type NestExpressApplication } from '@nestjs/platform-express';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import request from 'supertest';
import { type App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { configureApp } from '../src/app.setup.js';

export const WEB_ORIGIN = 'http://localhost:3000';

/** Headers the web client sends on cookie-authenticated auth routes. */
export const TRUSTED_HEADERS = { Origin: WEB_ORIGIN, 'X-Requested-With': 'fetch' };

export interface TestApp {
  app: NestExpressApplication;
  server: App;
}

/** `TRUSTED_HEADERS` for an app booted with `useProductionEnv`. */
export const PRODUCTION_HEADERS = { Origin: 'https://waven.test', 'X-Requested-With': 'fetch' };

/**
 * Switches this test file's env to a deployable production configuration (https
 * origins, the S3 driver and a real mail driver). Call it before `createTestApp`;
 * Vitest isolates each file, so other suites keep the test env.
 */
export function useProductionEnv(): void {
  Object.assign(process.env, {
    NODE_ENV: 'production',
    WEB_URL: 'https://waven.test',
    CORS_ORIGINS: 'https://waven.test',
    MEDIA_PUBLIC_URL: 'https://media.waven.test',
    STREAM_BASE_URL: 'https://waven.test/api',
    STORAGE_DRIVER: 's3',
    S3_BUCKET: 'waven-test',
    S3_ENDPOINT: 'https://s3.waven.test',
    S3_ACCESS_KEY_ID: 'test-key',
    S3_SECRET_ACCESS_KEY: 'test-secret',
    MAIL_DRIVER: 'log',
  });
}

/**
 * Boots the real AppModule. Import it lazily so a test can tweak env vars first;
 * `customize` can override providers (for example, a fake payment provider).
 */
export async function createTestApp(
  customize: (builder: TestingModuleBuilder) => TestingModuleBuilder = (builder) => builder,
): Promise<TestApp> {
  const { AppModule } = await import('../src/app.module.js');
  const moduleRef = await customize(Test.createTestingModule({ imports: [AppModule] })).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  return { app, server: app.getHttpServer() as App };
}

export async function resetDatabase(app: NestExpressApplication): Promise<void> {
  await app
    .get(DataSource)
    .query(
      'TRUNCATE TABLE "tracks", "albums", "artists", "refresh_tokens", "users", "webhook_events" CASCADE',
    );
}

/** Reads one cookie value from a response's `Set-Cookie` headers. */
export function getCookie(response: request.Response, name: string): string | undefined {
  const header = response.headers['set-cookie'] as string[] | string | undefined;
  const cookies = Array.isArray(header) ? header : header ? [header] : [];
  const match = cookies.find((cookie) => cookie.startsWith(`${name}=`));
  return match?.slice(name.length + 1).split(';')[0];
}

export function getSetCookie(response: request.Response, name: string): string | undefined {
  const header = response.headers['set-cookie'] as string[] | string | undefined;
  const cookies = Array.isArray(header) ? header : header ? [header] : [];
  return cookies.find((cookie) => cookie.startsWith(`${name}=`));
}

export interface LoggedIn {
  accessToken: string;
  refreshToken: string;
}

export async function testLogin(
  server: App,
  body: { email: string; admin?: boolean; displayName?: string },
): Promise<LoggedIn> {
  const response = await request(server).post('/auth/test-login').send(body).expect(200);
  const refreshToken = getCookie(response, 'waven_refresh');
  if (!refreshToken) {
    throw new Error('test-login did not set the refresh cookie');
  }
  return { accessToken: (response.body as { accessToken: string }).accessToken, refreshToken };
}

export function refresh(server: App, refreshToken: string) {
  return request(server)
    .post('/auth/refresh')
    .set(TRUSTED_HEADERS)
    .set('Cookie', `waven_refresh=${refreshToken}`);
}
