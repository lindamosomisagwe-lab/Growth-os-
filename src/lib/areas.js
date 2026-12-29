import { WHEEL_DIMENSIONS } from './wheel.js';

export const AREAS = WHEEL_DIMENSIONS.map(({ key, label }) => ({
  key, label: label.charAt(0) + label.slice(1).toLowerCase(),
}));

// Goals have been saved with keys and with labels over time.
export function areaLabel(value) {
  if (!value) return '';
  let key = String(value).toLowerCase().replace(/ & /g, '_').replace(/ /g, '_');
  if (key === 'personal_growth') key = 'personal_development'; // the old default
  return AREAS.find((area) => area.key === key)?.label || String(value);
}
export const areaKey = (value) => AREAS.find((area) => area.label === areaLabel(value))?.key || '';

export const MOODS = [
  { id: 'happy', label: 'great' },
  { id: 'content', label: 'good' },
  { id: 'neutral', label: 'okay' },
  { id: 'sad', label: 'low' },
  { id: 'angry', label: 'rough' },
];
export const moodLabel = (id) => MOODS.find((mood) => mood.id === id)?.label || '';
