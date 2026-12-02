import {validSession} from './session.mjs';
export const STORAGE_KEY='phoneapps-workout-v1';
export function readHistory(storage) {
  const raw=storage.getItem(STORAGE_KEY);
  if(raw===null) return [];
  const data=JSON.parse(raw);
  if(data.version!==1 || !Array.isArray(data.sessions) || !data.sessions.every(validSession)) throw new Error('Invalid history');
  return data.sessions.map(s=>({...s,running:false}));
}
export function writeHistory(storage, sessions) { storage.setItem(STORAGE_KEY, JSON.stringify({version:1,sessions})); }
