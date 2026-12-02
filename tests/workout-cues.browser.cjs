// Checks Web Audio scheduling with a fake audio device and the real app clock/UI.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const context=await browser.newContext({serviceWorkers:'block'}),page=await context.newPage();
 await page.addInitScript(()=>{
   window.recordedTones=[];
   window.AudioContext=class {
     state='running';destination={};get currentTime(){return performance.now()/1000;}
     resume(){return Promise.resolve();}
     createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}};}
     createOscillator(){const record={start:null,stops:[]};return {frequency:{value:0},connect(){},disconnect(){},start(at){record.start=at;window.recordedTones.push(record);},stop(at){record.stops.push(at??performance.now()/1000);}};}
   };
 });
 await page.clock.install();await page.goto(`${process.env.WORKOUT_BASE_URL||'http://127.0.0.1:3000'}/workout/`);
 const count=()=>page.evaluate(()=>recordedTones.length);
 await page.locator('#start').click();await page.locator('#forward').click(); // Start exercise one immediately.
 await page.clock.runFor(10100);assert.equal(await count(),1);
 await page.clock.runFor(10000);assert.equal(await count(),3);
 const pair=await page.evaluate(()=>recordedTones.slice(-2).map(t=>t.start));assert.ok(Math.abs(pair[1]-pair[0]-.24)<1e-6);
 await page.locator('#toggle').click();const frozen=await count();await page.clock.runFor(5000);assert.equal(await count(),frozen);
 assert.ok(await page.evaluate(()=>recordedTones.every(t=>t.stops.length===2))); // Pause cancels scheduled tones.
 await page.locator('#toggle').click();await page.clock.runFor(9000);assert.equal(await count(),6); // 27, 28, 29 seconds.
 await page.locator('#sound').uncheck();await page.clock.runFor(12000);assert.equal(await count(),6);
 // Reach side plank while paused so navigation cannot consume exercise time.
 await page.locator('#toggle').click();
 for(let i=0;i<10;i++)await page.locator('#forward').click();
 assert.equal(await page.locator('#exercise').innerText(),'Side plank');
 await page.locator('#sound').check();await page.evaluate(()=>{recordedTones=[];});await page.locator('#toggle').click();
 await page.clock.runFor(10100);assert.equal(await count(),1);
 await page.clock.runFor(10000);assert.equal(await count(),6);assert.equal(await page.locator('#exercise').innerText(),'Change sides');
 await page.clock.runFor(5000);assert.equal(await count(),9);assert.match(await page.locator('#instruction').innerText(),/^Left/);
 await page.clock.runFor(10000);assert.equal(await count(),10);
 await page.clock.runFor(10000);assert.equal(await count(),15);assert.equal(await page.locator('#start').isVisible(),true);
 await browser.close();console.log('PASS: 10/20-second beep counts, double-beep spacing, countdowns, cancellation, mute, changeover and per-side cues');
})().catch(error=>{console.error(error);process.exit(1)});
