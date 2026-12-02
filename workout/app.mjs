import {EXERCISES, STAGES, TOTAL_SECONDS, sideAt, sidePhase, timerCues, formatDuration} from './routine.mjs';
import {createSession, advance, navigate, finishSession} from './session.mjs';
import {readHistory, writeHistory, STORAGE_KEY} from './storage.mjs';
import {figure} from './figures.mjs';
const $=id=>document.getElementById(id);
const format=formatDuration;
const tones=new Set();
let sessions=[], session=null, canSave=true, lastTick=0, lastSave=0, cueKey='', wakeLock=null, soundContext=null;
try { sessions=readHistory(localStorage); } catch {
  canSave=false; $('storage-warning').hidden=false;
  $('storage-warning').textContent='Saved history could not be read. Existing data has been left untouched. This practice can still be exported, but will not be saved in this browser.';
}
session=sessions.find(s=>s.status==='active') || null;
if(session) $('notice').textContent='Your interrupted practice is paused. Resume when you’re ready, or end and save it.';
function save() {
  if(session) session.updatedAt=new Date().toISOString();
  if(!canSave) return;
  try { writeHistory(localStorage,sessions); $('storage-warning').hidden=true; }
  catch { $('storage-warning').hidden=false; $('storage-warning').textContent='Practice could not be saved on this device. Use History → Export to keep a copy before leaving.'; }
}
function speak(text) {
  if(!$('sound').checked || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const utterance=new SpeechSynthesisUtterance(text); utterance.rate=1.05;
  speechSynthesis.speak(utterance);
}
function beep(count=1) {
  if(!$('sound').checked || !soundContext || soundContext.state!=='running') return;
  for(let i=0;i<count;i++) {
    const oscillator=soundContext.createOscillator(), gain=soundContext.createGain(), now=soundContext.currentTime+i*.24;
    oscillator.frequency.value=720; gain.gain.setValueAtTime(.07,now); gain.gain.exponentialRampToValueAtTime(.001,now+.13);
    oscillator.connect(gain); gain.connect(soundContext.destination); tones.add(oscillator);
    oscillator.onended=()=>{tones.delete(oscillator);oscillator.disconnect();gain.disconnect();};
    oscillator.start(now); oscillator.stop(now+.14);
  }
}
function unlockSound() {
  if(!$('sound').checked) return;
  try { const Audio=window.AudioContext || window.webkitAudioContext; if(Audio) { soundContext ||=new Audio(); soundContext.resume().catch(()=>{}); } } catch {}
}
async function screenAwake() {
  if(!navigator.wakeLock || document.hidden || !session?.running) return;
  try { const lock=await navigator.wakeLock.request('screen'); if(!session?.running || document.hidden) await lock.release(); else { wakeLock=lock; lock.addEventListener('release',()=>{if(wakeLock===lock) wakeLock=null;}); } } catch {}
}
function releaseScreen() { const lock=wakeLock; wakeLock=null; if(lock) lock.release().catch(()=>{}); }
function silence() { if('speechSynthesis' in window) speechSynthesis.cancel(); for(const tone of tones) {try {tone.stop();} catch {}} tones.clear(); }
function pause(message='Paused. Take your time.') {
  if(!session || session.status!=='active') return;
  session.running=false; silence(); releaseScreen(); $('notice').textContent=message; save(); render();
}
function resume() {
  if(!session || session.status!=='active') return;
  unlockSound(); session.running=true; lastTick=performance.now(); cueKey='';
  $('notice').textContent=''; save(); screenAwake(); render();
}
function start() {
  session=createSession(); sessions.unshift(session); resume(); window.scrollTo(0,0);
}
function transitionKey() {
  if(!session || session.status!=='active') return '';
  const stage=STAGES[session.stage]; return `${session.stage}:${stage.kind==='work' && stage.exercise===11 ? sideAt(session.elapsed) : ''}`;
}
function announce() {
  if(!session?.running) return;
  const stage=STAGES[session.stage], exercise=EXERCISES[stage.exercise];
  const key=transitionKey();
  if(key!==cueKey) {
    cueKey=key;
    speak(stage.kind==='prepare' ? 'Get ready. Start with jumping jacks.' : stage.kind==='rest' ? `Rest. Next, ${exercise.name}.` : stage.exercise===11 ? (sideAt(session.elapsed)==='Switch' ? 'Change sides. Five seconds to get ready.' : `${sideAt(session.elapsed)} side plank. Twenty seconds.`) : exercise.name);
  }
}
function render() {
  const active=session?.status==='active';
  document.body.classList.toggle('practicing',Boolean(active));
  $('navigation').hidden=!active; $('start').hidden=active; $('finish').hidden=!active;
  $('history-count').textContent=sessions.length;
  if(active) {
    const stage=STAGES[session.stage], ex=EXERCISES[stage.exercise];
    const side=stage.kind==='work' && ex.id===11 ? sidePhase(session.elapsed) : null;
    const switching=side?.kind==='transition';
    $('phase').textContent=session.running ? (switching ? 'CHANGE SIDES' : {prepare:'GET READY', rest:'BREATHE & RESET',work:'LET’S MOVE'}[stage.kind]) : 'PAUSED';
    $('position').textContent=`${String(stage.exercise+1).padStart(2,'0')} / ${EXERCISES.length}`;
    $('exercise').textContent=stage.kind==='prepare' ? 'Get ready' : stage.kind==='rest' ? 'Take a rest' : switching ? 'Change sides' : ex.name;
    $('instruction').textContent=stage.kind==='prepare' ? 'Find a little space. We’ll start with jumping jacks.' : stage.kind==='rest' ? `Coming up: ${ex.name}` : ex.id===11 ? (switching ? 'Take 5 seconds to get into position on your left side.' : `${side.name} side · ${side.name==='Right' ? 'A 5-second break follows to change sides.' : 'The final stretch. Keep breathing.'}`) : ex.instruction;
    $('figure').innerHTML=figure(ex.pose);
    const remaining=side ? side.remaining : stage.seconds-session.elapsed;
    $('remaining').textContent=format(remaining);
    $('timer-label').textContent=stage.kind==='work' && ex.id===11 ? (switching ? 'SECONDS TO CHANGE SIDES' : `${side.name.toUpperCase()} SIDE · 20 SECONDS`) : stage.kind==='work' ? 'SECONDS OF MOVEMENT' : 'SECONDS TO PREPARE';
    $('progress').value=(STAGES.slice(0,session.stage).reduce((sum,s)=>sum+s.seconds,0)+session.elapsed)/TOTAL_SECONDS;
    $('next').textContent=stage.kind!=='work' ? `Up next · ${ex.name}` : ex.id===11 ? (side.name==='Right' ? 'Up next · 5 seconds to change sides' : switching ? 'Up next · Left side plank' : 'Up next · You’re done!') : `Up next · ${EXERCISES[ex.id+1].name}`;
    $('toggle').textContent=session.running?'Pause':'Resume';
    $('previous').disabled=stage.exercise===0;
    $('forward').disabled=stage.kind==='work' && stage.exercise===EXERCISES.length-1;
  } else {
    const ended=Boolean(session);
    $('phase').textContent=ended?'PRACTICE SAVED':'READY WHEN YOU ARE';
    $('position').textContent=ended?`${session.completed.length} / 12 finished`:'12 exercises';
    $('exercise').textContent=ended ? (session.status==='completed'?'You showed up. Well done!':'Every bit counts.') : 'Your daily reset';
    $('instruction').textContent=ended ? `${format(session.workSeconds)} of movement recorded. Your practice is in History.` : 'A chair, a wall, and a little space. Let’s move.';
    $('remaining').textContent=format(ended?session.activeSeconds:TOTAL_SECONDS);
    $('timer-label').textContent=ended?'PRACTICE TIME · EXCLUDES PAUSES':'TOTAL ROUTINE · INCLUDES RESTS';
    $('figure').innerHTML=figure(ended?'high':'jack');
    $('progress').value=ended?session.completed.length/EXERCISES.length:0;
    $('next').textContent=ended?'Make a little room for yourself again tomorrow.':'18 sec to get ready · Start with jumping jacks';
    $('start').innerHTML=ended?'Start another workout <span>→</span>':'Start workout <span>→</span>';
    if(ended && !$('storage-warning').hidden) $('phase').textContent='PRACTICE FINISHED';
  }
  for(const [i,row] of [...$('routine').children].entries()) {
    row.classList.toggle('current',Boolean(active && STAGES[session.stage].exercise===i));
    row.classList.toggle('done',Boolean(session?.completed.includes(i)));
    row.querySelector('.number').textContent=session?.completed.includes(i)?'✓':String(i+1).padStart(2,'0');
  }
  announce();
}
function renderHistory() {
  $('history-count').textContent=sessions.length;
  $('export').disabled=!sessions.length;
  $('history-stats').replaceChildren();
  for(const [value,label] of [[sessions.filter(s=>s.status==='completed').length,'complete routines'],[`${Math.round(sessions.reduce((sum,s)=>sum+s.workSeconds,0)/60)}`,'minutes of movement']]) {
    const div=document.createElement('div');div.className='stat';const strong=document.createElement('strong');strong.textContent=value;
    const span=document.createElement('span');span.textContent=label;div.append(strong,span);$('history-stats').append(div);
  }
  $('history-list').replaceChildren();
  if(!sessions.length) { const p=document.createElement('p');p.className='empty';p.textContent='Your first step starts here. Finish a workout and watch your practice build up.';$('history-list').append(p); }
  for(const s of sessions) {
    const article=document.createElement('article');article.className='history-item';
    const title=document.createElement('h3');title.textContent=new Date(s.startedAt).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
    const detail=document.createElement('p');detail.textContent=`${s.status==='active'?'In progress · paused':s.status==='completed'?'Completed':'Partial practice'} · ${s.completed.length}/12 exercises finished`;
    const time=document.createElement('p');time.textContent=`${format(s.activeSeconds)} practice · ${format(s.workSeconds)} movement · pauses excluded`;
    article.append(title,detail,time);
    const skipped=s.skipped.filter(i=>!s.completed.includes(i));
    if(skipped.length) { const p=document.createElement('p');p.textContent=`Skipped: ${skipped.map(i=>EXERCISES[i].name).join(', ')}`;article.append(p); }
    $('history-list').append(article);
  }
}
function showTab(name) {
  if(name==='history' && session?.running) { syncClock(); pause('Paused while you review your history.'); }
  for(const id of ['practice','history']) {
    $(id).hidden=id!==name; $(`${id}-tab`).setAttribute('aria-selected',String(id===name));$(`${id}-tab`).tabIndex=id===name?0:-1;
  }
  if(name==='history') renderHistory();
}
function syncClock() {
  const now=performance.now();
  if(!session?.running) { lastTick=now; return; }
  const elapsed=(now-lastTick)/1000;lastTick=now;
  // A throttled browser cannot deliver reliable cues. Never silently count a long gap.
  if(elapsed>2) { pause('Timer paused after an interruption. Resume when you’re ready.'); return; }
  const beforeStage=session.stage, beforeElapsed=session.elapsed;
  advance(session,elapsed);
  if(session.status!=='active') { silence(); releaseScreen(); save(); speak(session.status==='completed'?'Well done. Workout complete.':'Practice finished and saved.'); }
  for(let i=beforeStage;i<=session.stage;i++) {
    const from=i===beforeStage ? beforeElapsed : 0;
    const to=i===session.stage ? session.elapsed : STAGES[i].seconds;
    for(const count of timerCues(STAGES[i],from,to)) beep(count);
  }
  if(now-lastSave>1000) { save();lastSave=now; }
}
$('summary').textContent='Your audio’s routine, at your pace. 30-second exercises, 10-second rests, and 20 seconds per side with 5 seconds to change position.';
$('routine-duration').textContent=`${format(TOTAL_SECONDS)} with preparation`;
for(const exercise of EXERCISES) {
  const li=document.createElement('li');
  li.innerHTML=`<span class="number">${exercise.id+1}</span><span class="name">${exercise.name}</span><span class="duration">${exercise.id===11?'20s · 5s rest · 20s':`${exercise.seconds}s`}</span>`;
  $('routine').append(li);
}
$('start').addEventListener('click',start);
$('toggle').addEventListener('click',()=>{if(session.running){syncClock();pause();}else resume();});
for(const [id,direction] of [['previous',-1],['forward',1]]) $(id).addEventListener('click',()=>{syncClock();if(session?.status!=='active')return;silence();navigate(session,direction);cueKey='';lastTick=performance.now();save();render();});
$('finish').addEventListener('click',()=>{syncClock();if(session?.status==='active')finishSession(session);silence();releaseScreen();$('notice').textContent='';save();render();});
$('sound').addEventListener('change',()=>{silence();if($('sound').checked){unlockSound();cueKey='';announce();}});
for(const name of ['practice','history']) {
  $(`${name}-tab`).addEventListener('click',()=>showTab(name));
  $(`${name}-tab`).addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();const target=event.key==='Home'?'practice':event.key==='End'?'history':name==='practice'?'history':'practice';showTab(target);$(`${target}-tab`).focus();}});
}
$('export').addEventListener('click',()=>{
  save();const blob=new Blob([JSON.stringify({version:1,exportedAt:new Date().toISOString(),sessions},null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`workout-history-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
document.addEventListener('visibilitychange',()=>{if(document.hidden && session?.running){syncClock();pause('Paused because the screen was hidden. Resume when you’re ready.');}});
window.addEventListener('pagehide',()=>{if(session?.running){syncClock();pause('Practice paused.');}save();silence();releaseScreen();});
window.addEventListener('storage',event=>{if(event.key===STORAGE_KEY){canSave=false;pause('Another tab changed your history. Reload to continue with the latest saved practice.');$('start').disabled=true;$('toggle').disabled=true;$('previous').disabled=true;$('forward').disabled=true;$('finish').disabled=true;$('storage-warning').hidden=false;$('storage-warning').textContent='History changed in another tab. This tab will not overwrite it. Reload before continuing.';}});
setInterval(()=>{syncClock();if(session?.running || session?.status!=='active')render();},100);
if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{$('notice').textContent='Offline setup is unavailable. You can still practice while this page is open.';});
render();
