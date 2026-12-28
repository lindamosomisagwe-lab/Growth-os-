export function localDateKey(date = new Date()) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function keyToDayNumber(key) {
  const [y,m,d] = String(key).split('-').map(Number);
  return Math.floor(Date.UTC(y, m-1, d) / 86400000);
}
export function streakFromDateKeys(keys = [], today = new Date()) {
  const days = [...new Set(keys.filter(Boolean).map(keyToDayNumber))].sort((a,b)=>b-a);
  if (!days.length) return 0;
  const todayNum = keyToDayNumber(localDateKey(today));
  if (days[0] !== todayNum && days[0] !== todayNum - 1) return 0;
  let streak = 1;
  for (let i=1;i<days.length;i++) {
    if (days[i] === days[i-1]-1) streak++; else break;
  }
  return streak;
}
export function coverUrlWithFallback(url) {
  if (!url || !url.includes('covers.openlibrary.org')) return url;
  return url.includes('?') ? `${url}&default=false` : `${url}?default=false`;
}
export function isBlankCover(img) {
  return !img || img.naturalWidth <= 1 || img.naturalHeight <= 1;
}
