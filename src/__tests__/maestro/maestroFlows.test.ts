// PHASE4_ROWS.md row 23: the Maestro flows exist, reach only the local backend and use no real
// email address. Sign in comes from E2E_EMAIL and E2E_PASSWORD, never from the flow text.
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

const FLOWS = [
  'new_user_first_meal.yaml',
  'log_meal.yaml',
  'gym_session.yaml',
  'goals.yaml',
  'export.yaml',
  'delete_account.yaml',
  'consent.yaml',
  'paywall_storekit.yaml',
  'notification_settings.yaml',
  'offline_then_online.yaml',
  'shared/sign_in.yaml',
  'shared/email_code.yaml',
];
const flowPath = (name: string) => join(__dirname, '../../../.maestro', name);
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);

describe.each(FLOWS)('.maestro/%s', (name) => {
  const text = () => readFileSync(flowPath(name), 'utf8');

  test('exists', () => {
    expect(existsSync(flowPath(name))).toBe(true);
  });

  test('links to no host but the local machine', () => {
    const hosts = [...text().matchAll(/\bhttps?:\/\/([^/:\s"'?#]+)/g)].map((m) => m[1]);
    expect(hosts.filter((host) => !LOCAL_HOSTS.has(host))).toEqual([]);
  });

  test('names no email outside example.test', () => {
    const emails = text().match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? [];
    expect(emails.filter((email) => !email.endsWith('@example.test'))).toEqual([]);
  });
});
