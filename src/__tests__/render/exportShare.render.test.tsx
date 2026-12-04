// useExportShare (src/lib/exportShare.ts), the one "Export my data" for Profile and Privacy:
// signed out it sends nothing, signed in it shares the export under settings.exportTitle,
// and a failed request shows the error with no share sheet. The API client and the share
// sheet are mocked, the queue is real.
import { Share } from 'react-native';

import { useToastStore } from '@/components/display/toastStore';
import { useExportShare } from '@/lib/exportShare';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, renderScreen } from './helpers';

const mockExport = jest.fn();
jest.mock('@/lib/api', () => ({
  api: { profile: { export: (...args: unknown[]) => mockExport(...args) } },
}));

const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.dismissedAction });

let exportData: () => Promise<void> = async () => undefined;
function Harness() {
  exportData = useExportShare().exportData;
  return null;
}

async function tapExport() {
  renderScreen(<Harness />);
  await act(() => exportData());
}

beforeEach(() => {
  mockExport.mockReset();
  share.mockClear();
  useToastStore.getState().dismiss();
});

afterEach(() => setQueueAccount(null));

test('signed out, Export sends no request, opens no share sheet and asks to sign in', async () => {
  await tapExport();
  expect(mockExport).not.toHaveBeenCalled();
  expect(share).not.toHaveBeenCalled();
  expect(useToastStore.getState().current?.message).toBe(en.onboarding.sessionExpired);
});

test('signed in, Export shares the JSON with the settings.exportTitle subject', async () => {
  await setQueueAccount('user-a');
  mockExport.mockResolvedValueOnce({ food_logs: [] });
  await tapExport();
  expect(mockExport).toHaveBeenCalledTimes(1);
  expect(share).toHaveBeenCalledWith({ message: JSON.stringify({ food_logs: [] }, null, 2) }, { subject: en.settings.exportTitle });
});

test('a failed export shows the error and opens no share sheet', async () => {
  await setQueueAccount('user-a');
  mockExport.mockRejectedValueOnce(new Error('500'));
  await tapExport();
  expect(share).not.toHaveBeenCalled();
  expect(useToastStore.getState().current).toMatchObject({ message: en.settings.exportError, tone: 'error' });
});
