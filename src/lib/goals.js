import { timeOf } from './dates.js';

export const goalState = (goal) => {
  if (goal.status === 'completed' || goal.status === 'done') return 'finished';
  if (goal.status === 'let_go' || goal.status === 'archived') return 'let_go';
  return 'active';
};

export function joinSteps(goals, steps) {
  return [...goals]
    .sort((a, b) => timeOf(b.createdAt) - timeOf(a.createdAt))
    .map((goal) => ({
      ...goal,
      steps: steps.filter((step) => step.goalId === goal.id)
        .sort((a, b) => timeOf(a.createdAt) - timeOf(b.createdAt) || (a.order || 0) - (b.order || 0)),
    }));
}

export function stepSummary(steps) {
  if (!steps.length) return 'no steps yet';
  const done = steps.filter((step) => step.completed).length;
  return `${done} of ${steps.length} ${steps.length === 1 ? 'step' : 'steps'} done`;
}

export const nextStep = (steps) => steps.find((step) => !step.completed);
