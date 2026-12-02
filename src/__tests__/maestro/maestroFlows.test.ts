// PHASE4_ROWS.md row 23: the Maestro flows exist, and every flow under .maestro/ reaches only
// the local backend and names no real email address. Sign in comes from E2E_EMAIL and
// E2E_PASSWORD, never from the flow text.
import { existsSync, readdirSync, readFileSync } from 'fs';
import { join } from 'path';

const MAESTRO_DIR = join(__dirname, '../../../.maestro');
const REQUIRED_FLOWS = [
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
];
const ALL_FLOWS = readdirSync(MAESTRO_DIR, { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.yaml'));
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);

test.each(REQUIRED_FLOWS)('.maestro/%s exists', (name) => {
  expect(existsSync(join(MAESTRO_DIR, name))).toBe(true);
});

describe.each(ALL_FLOWS)('.maestro/%s', (name) => {
  const text = () => readFileSync(join(MAESTRO_DIR, name), 'utf8');

  test('links to no host but the local machine', () => {
    const hosts = [...text().matchAll(/\bhttps?:\/\/([^/:\s"'?#]+)/g)].map((m) => m[1]);
    expect(hosts.filter((host) => !LOCAL_HOSTS.has(host))).toEqual([]);
  });

  test('names no email outside example.test', () => {
    const emails = text().match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? [];
    expect(emails.filter((email) => !email.endsWith('@example.test'))).toEqual([]);
  });
});
