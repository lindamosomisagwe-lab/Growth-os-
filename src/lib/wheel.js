export const WHEEL_DIMENSIONS = [
  { key: 'mental_health', label: 'Mental Health', color: '#4969BA' },
  { key: 'physical_health', label: 'Physical Health', color: '#173D32' },
  { key: 'career_finances', label: 'Career & Finances', color: '#F4BC39' },
  { key: 'life_vision', label: 'Life Vision', color: '#4969BA' },
  { key: 'personal_development', label: 'Personal Development', color: '#70172C' },
  { key: 'spirituality', label: 'Spirituality', color: '#E56D3D' },
  { key: 'creativity', label: 'Creativity', color: '#173D32' },
  { key: 'relationships', label: 'Relationships', color: '#DCA2C2' },
];
export const emptyRatings = () => Object.fromEntries(WHEEL_DIMENSIONS.map(d => [d.key, null]));
export function normalizeRatings(input = {}) {
  const out = emptyRatings();
  for (const d of WHEEL_DIMENSIONS) {
    const v = Number(input?.[d.key]);
    if (Number.isFinite(v) && v >= 1 && v <= 10) out[d.key] = v;
  }
  return out;
}
export function wheelAverage(ratings = {}) {
  const vals = WHEEL_DIMENSIONS.map(d => ratings[d.key]).filter(v => Number.isFinite(v));
  if (!vals.length) return null;
  return Math.round((vals.reduce((a,b)=>a+b,0)/vals.length)*10)/10;
}
export function ratedCount(ratings = {}) {
  return WHEEL_DIMENSIONS.filter(d => Number.isFinite(ratings[d.key])).length;
}
export function lowestRatedDimension(ratings = {}) {
  const rated = WHEEL_DIMENSIONS.filter(d => Number.isFinite(ratings[d.key]));
  if (!rated.length) return null;
  return rated.reduce((low,d)=> ratings[d.key] < ratings[low.key] ? d : low, rated[0]);
}
