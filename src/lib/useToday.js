import { useEffect, useState } from 'react';
import { localDateKey } from './progress';

// Today's date, kept right when a page stays open past midnight.
export default function useToday() {
  const [today, setToday] = useState(localDateKey());
  useEffect(() => {
    const check = () => setToday(localDateKey());
    const timer = setInterval(check, 30000);
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  return today;
}
