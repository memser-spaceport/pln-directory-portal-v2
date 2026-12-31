import { getNotifications } from '@/services/push-notifications.service';

it('LAB-3838: asks the API for read updates and for a text', async () => {
  global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({}) }) as unknown as typeof fetch;
  await getNotifications('t', { limit: 20, offset: 20, readOnly: true, search: 'a & b' });
  const url = new URL((global.fetch as jest.Mock).mock.calls[0][0], 'http://api');
  expect(Object.fromEntries(url.searchParams)).toEqual({
    limit: '20',
    offset: '20',
    readOnly: 'true',
    search: 'a & b',
  });

  await getNotifications('t', { limit: 10, readOnly: false, search: '' });
  const plain = new URL((global.fetch as jest.Mock).mock.calls[1][0], 'http://api');
  expect(Object.fromEntries(plain.searchParams)).toEqual({ limit: '10' });
});
