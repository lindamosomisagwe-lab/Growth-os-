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
  assert.equal(areaLabel('Personal Growth'), 'Personal Growth');
});
