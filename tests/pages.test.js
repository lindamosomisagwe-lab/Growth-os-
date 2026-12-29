import test from 'node:test';
import assert from 'node:assert/strict';
import { reviseWords } from '../src/lib/revise.js';
import { entryDay, monthName, quietDays, relativeDay, sortEntries, toDate } from '../src/lib/dates.js';
import { goalState, joinSteps, nextStep, stepSummary } from '../src/lib/goals.js';
import { areaKey, areaLabel } from '../src/lib/areas.js';

test('a revised line crosses out only the words that changed', () => {
  assert.deepEqual(reviseWords('Finish the first ten songs', 'Finish the first five songs'), [
    { type: 'same', text: 'Finish the first' }, { type: 'out', text: 'ten' },
    { type: 'in', text: 'five' }, { type: 'same', text: 'songs' },
  ]);
  assert.deepEqual(reviseWords('Run', 'Run'), [{ type: 'same', text: 'Run' }]);
  assert.deepEqual(reviseWords('', 'New words'), [{ type: 'in', text: 'New words' }]);
});

test('check-in days work for old and new entries', () => {
  assert.equal(entryDay({ localDateKey: '2026-12-25' }), '2026-12-25');
  assert.equal(entryDay({ createdAt: new Date(2026, 11, 24, 9) }), '2026-12-24');
  assert.equal(quietDays('2026-12-28', '2026-12-25'), 'two quiet days in between. that’s allowed');
  assert.equal(quietDays('2026-12-28', '2026-12-26'), 'one quiet day in between. that’s allowed');
  assert.equal(quietDays('2026-12-28', '2026-12-27'), null);
  assert.equal(quietDays('2027-03-15', '2027-03-13'), 'one quiet day in between. that’s allowed'); // clocks change
  assert.equal(relativeDay('2026-12-27', '2026-12-28'), 'Yesterday');
  assert.equal(relativeDay('2026-12-25', '2026-12-28'), 'On Friday');
  assert.deepEqual(sortEntries([{ localDateKey: '2026-12-01' }, { localDateKey: '2026-12-09' }]).map(entryDay), ['2026-12-09', '2026-12-01']);
  assert.equal(monthName(new Date(2025, 11, 1), new Date(2026, 0, 1)), 'December 2025');
  assert.equal(toDate({ seconds: 0 }).getTime(), 0);
  assert.equal(toDate('not a date'), null);
});

test('goals keep their steps in order and know their state', () => {
  const [goal] = joinSteps([{ id: 'g' }], [
    { id: 'b', goalId: 'g', createdAt: new Date(2) }, { id: 'a', goalId: 'g', createdAt: new Date(1), completed: true }, { id: 'x', goalId: 'other' },
  ]);
  assert.deepEqual(goal.steps.map((s) => s.id), ['a', 'b']);
  assert.equal(nextStep(goal.steps).id, 'b');
  assert.equal(stepSummary(goal.steps), '1 of 2 steps done');
  assert.equal(goalState({}), 'active');
  assert.equal(goalState({ status: 'in-progress' }), 'active');
  assert.equal(goalState({ status: 'let_go' }), 'let_go');
});

test('life areas read old labels and keys the same way', () => {
  assert.equal(areaLabel('career_finances'), 'Career & finances');
  assert.equal(areaLabel('Career & Finances'), 'Career & finances');
  assert.equal(areaKey('Mental Health'), 'mental_health');
  assert.equal(areaKey('Personal Growth'), 'personal_development');
  assert.equal(areaLabel('Something else'), 'Something else');
});

test('letters open on the chosen day wherever you are', async () => {
  const { letterState } = await import('../src/lib/letters.js');
  assert.equal(letterState({ revealDateKey: '2027-06-01', status: 'sealed' }, '2027-05-31').wait, 1);
  assert.equal(letterState({ revealDateKey: '2027-06-01', status: 'sealed' }, '2027-06-01').state, 'ready');
  assert.equal(letterState({ revealDateKey: '2027-06-01', status: 'opened' }, '2027-06-02').state, 'opened');
});

test('page analytics keep campaign tags and nothing personal', async () => {
  const { cleanUrl } = await import('../src/lib/tracking.js');
  assert.equal(cleanUrl('https://everindraft.vercel.app/library?area=mental_health'), 'https://everindraft.vercel.app/library');
  assert.equal(cleanUrl('https://everindraft.vercel.app/signup?code=EID-ABCD-2345&utm_source=ig'), 'https://everindraft.vercel.app/signup?utm_source=ig');
});

test('saves give up after a while instead of waiting forever', async () => {
  const { within } = await import('../src/lib/save.js');
  await assert.rejects(within(new Promise(() => {}), 20));
  assert.equal(await within(Promise.resolve('ok'), 20), 'ok');
});

test('every library item is complete and used once', async () => {
  const { RESOURCES } = await import('../src/data/resources.js');
  const { AREAS } = await import('../src/lib/areas.js');
  assert.equal(new Set(RESOURCES.map((r) => r.id)).size, RESOURCES.length);
  assert.equal(new Set(RESOURCES.map((r) => r.ref)).size, RESOURCES.length);
  for (const r of RESOURCES) {
    assert.ok(r.title && r.author && r.description && AREAS.some((a) => a.key === r.dimension), r.id);
    assert.match(r.ref, { book: /^97[89]\d{10}$/, article: /^https:\/\// }[r.type] || /^[\w-]{11}$/, r.id);
  }
  for (const { key } of AREAS) assert.equal(RESOURCES.filter((r) => r.dimension === key && r.start).length, 1, key);
});
