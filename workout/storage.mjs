import {STAGES} from './routine.mjs';
import {validSession} from './session.mjs';
export const STORAGE_KEY='phoneapps-workout-v1';
export function readHistory(storage) {
  const raw=storage.getItem(STORAGE_KEY);
  if(raw===null) return [];
  const data=JSON.parse(raw);
  if(data.version!==1 || !Array.isArray(data.sessions) || !data.sessions.every(validSession)) throw new Error('Invalid history');
  return data.sessions.map(s=>{
    const restored={...s,running:false};
    // Preserve historical totals; resume legacy left-side practice at the same work time.
    if(s.status==='active' && s.routineVersion!==2) {
      if(STAGES[s.stage].exercise===11 && STAGES[s.stage].kind==='work' && s.elapsed>=20) restored.elapsed+=5;
      restored.routineVersion=2;
    }
    return restored;
  });
}
export function writeHistory(storage, sessions) { storage.setItem(STORAGE_KEY, JSON.stringify({version:1,sessions})); }
