import { test } from 'node:test';
import assert from 'node:assert/strict';
import { refreshInbox, parseInbox } from '../src/utils/reminderInbox';
import type { PaymentReminder } from '../src/utils/reminders';
const now = new Date(2026, 10, 17, 12);
const item: PaymentReminder = { key: 'expense:bill', title: 'Descrição privada', dueDate: '2026-11-18', value: 500, kind: 'boleto', month: '2026-11', count: 1, paid: false };

test('in-app notices start three days before due date independent of Android permission and never repeat on refresh', () => {
  assert.equal(refreshInbox([], [item], new Date(2026, 10, 14)).length, 0);
  const inbox = refreshInbox([], [item], new Date(2026, 10, 15));
  assert.equal(inbox.length, 1); assert.equal(inbox[0].stage, 'before');
  assert.deepEqual(refreshInbox(inbox, [item], now), inbox);
  assert.equal(JSON.stringify(inbox).includes('Descrição privada'), false); assert.equal(JSON.stringify(inbox).includes('500'), false);
});
test('mark-read state survives refresh and a due-date notice is a distinct later event', () => {
  const inbox = refreshInbox([], [item], now).map(r => ({ ...r, readAt: now.getTime() }));
  const updated = refreshInbox(inbox, [item], new Date(2026, 10, 18, 9));
  assert.equal(updated.length, 2); assert.equal(updated.find(r => r.stage === 'before')?.readAt, now.getTime());
  assert.equal(updated.find(r => r.stage === 'due')?.readAt, undefined);
});
test('paid notices remain as history, deleted or rescheduled sources are removed, already paid never creates a notice', () => {
  const inbox = refreshInbox([], [item], now), paid = { ...item, paid: true };
  assert.equal(refreshInbox(inbox, [paid], now).length, 1);
  assert.equal(refreshInbox([], [paid], now).length, 0);
  assert.equal(refreshInbox(inbox, [], now).length, 0);
  assert.equal(refreshInbox(inbox, [{ ...item, dueDate: '2026-12-20' }], now).length, 0);
  assert.equal(refreshInbox(inbox, [paid], new Date(2026, 10, 18)).length, 1);
});
test('inbox persistence validates input and retains at most 80 recent references', () => {
  const items = Array.from({ length: 100 }, (_, i) => ({ ...item, key: `expense:${i}` }));
  const inbox = refreshInbox([], items, now);
  assert.equal(inbox.length, 80); assert.deepEqual(parseInbox(JSON.stringify(inbox)), inbox);
  assert.deepEqual(parseInbox('{broken'), []); assert.deepEqual(parseInbox('[{"id":"bad"}]'), []);
  assert.equal(refreshInbox(inbox, items.map(i => ({ ...i, paid: true })), new Date(2027, 4, 1)).length, 0);
});

test('each card, boleto and Pix gets only two stages across early, due and overdue days', () => {
  const sources = (['card', 'boleto', 'pix'] as const).map(kind => ({ ...item, kind, key: `${kind}:one` }));
  const original = structuredClone(sources);
  let inbox = refreshInbox([], sources, new Date(2026, 10, 15, 9));
  assert.equal(inbox.length, 3);
  inbox = inbox.map(r => ({ ...r, readAt: 123 }));
  for (const day of [16, 17]) assert.deepEqual(refreshInbox(inbox, sources, new Date(2026, 10, day, 9)), inbox);
  inbox = refreshInbox(inbox, sources, new Date(2026, 10, 18, 9));
  assert.equal(inbox.length, 6);
  assert.equal(inbox.filter(r => r.stage === 'due' && !r.readAt).length, 3);
  assert.deepEqual(refreshInbox(inbox, sources, new Date(2026, 10, 20, 9)), inbox);
  assert.deepEqual(refreshInbox(inbox, sources, new Date(2027, 4, 1, 9)), []);
  assert.deepEqual(sources, original);
});

test('the early inbox stage crosses calendar years and leap February in local dates', () => {
  for (const [dueDate, before, tooEarly] of [
    ['2027-01-02', new Date(2026, 11, 30), new Date(2026, 11, 29)],
    ['2028-03-01', new Date(2028, 1, 27), new Date(2028, 1, 26)],
  ] as const) {
    assert.equal(refreshInbox([], [{ ...item, dueDate }], tooEarly).length, 0);
    assert.equal(refreshInbox([], [{ ...item, dueDate }], before)[0].stage, 'before');
  }
});
