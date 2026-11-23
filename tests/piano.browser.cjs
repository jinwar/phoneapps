// Run with a static server on port 8000: node tests/piano.browser.cjs
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},ignoreHTTPSErrors:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  const port={id:'test',name:'Test piano',state:'connected',type:'input',async open(){},async close(){}};
  navigator.requestMIDIAccess=async()=>({inputs:new Map([['test',port]])});
  window.sendMidi=data=>port.onmidimessage?.({data});
 });
 // Expose the real notation instance for geometric regression checks.
 await page.route('**/practice.js*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('const notation=new PianoNotation','const notation=window.testNotation=new PianoNotation')});});
 await page.goto('http://localhost:8000/piano/');
 await page.waitForFunction(()=>document.querySelector('#demo').disabled===false);
 assert.equal(await page.locator('#score-title').textContent(),'Canon in D');
 assert.equal(await page.locator('#score-keyboard .expected').getAttribute('data-note'),'50');
 assert.ok(await page.locator('#score-stage').evaluate(e=>e.classList.contains('score-focused')));
 const checkGeometry=()=>page.evaluate(()=>{
  const n=testNotation;let checked=0;
  for(let i=0;i<n.events.length;i++){
   const e=n.events[i];n.position(i);
   const p=n.points.find(p=>!p.end&&Math.abs(p.time-e.time)<.00001);
   if(e.expected.length&&(!p?.pitched||Math.abs(parseFloat(n.line.style.left)-p.x)>.01))throw Error(`Wrong onset at ${i}`);
   if(p?.pitched)checked++;
  }
  for(let i=1;i<n.points.length;i++){
   const a=n.points[i-1],b=n.points[i];
   if(a.system===b.system&&a.x>b.x+.1)throw Error(`Cursor moves backwards at beat ${b.time}`);
  }
  n.position(0);return checked;
 });
 assert.ok(await checkGeometry()>300);
 await page.click('#score-connect');await page.click('#usb');
 // Paused expected and physically pressed states overlap; pedal alone is not a press.
 await page.evaluate(()=>{sendMidi([144,50,100]);});
 assert.equal(await page.locator('#score-keyboard .expected.pressed').count(),1);
 await page.evaluate(()=>{sendMidi([176,64,127]);sendMidi([128,50,0]);});
 assert.equal(await page.locator('#score-keyboard .pressed').count(),0);
 await page.click('#fullscreen-score');await page.click('#practice');
 await page.evaluate(()=>sendMidi([144,51,100]));
 assert.equal(await page.locator('#progress').textContent(),'1 / 348');
 assert.equal(await page.locator('#score-keyboard .pressed').getAttribute('data-note'),'51');
 await page.evaluate(()=>sendMidi([128,51,0]));
 // Play every chord through the MIDI transport and follower, checking its marker.
 const total=await page.evaluate(()=>{
  const n=testNotation;
  for(let i=0;i<n.events.length;i++){
   const e=n.events[i];if(!e.expected.length)continue;
   if(n.index!==i)throw Error(`Practice missed event ${i}, at ${n.index}`);
   e.expected.forEach(note=>sendMidi([144,note,100]));
   e.expected.forEach(note=>sendMidi([128,note,0]));
  }
  return n.events.length;
 });
 assert.match(await page.locator('#progress').textContent(),/Complete/);
 assert.equal(await page.locator('#score-keyboard .expected').count(),0);
 await page.click('#restart');await page.click('#demo');await page.waitForTimeout(800);
 assert.ok(await page.evaluate(()=>testNotation.beat>0));
 await page.click('#demo');await page.click('#restart');
 await page.screenshot({path:'/tmp/piano-phone.png'});
 await page.setViewportSize({width:844,height:390});await page.waitForTimeout(400);
 await checkGeometry();
 assert.ok(await page.locator('#score-window').evaluate(e=>e.clientHeight>70));
 await page.screenshot({path:'/tmp/piano-landscape.png'});
 assert.deepEqual(errors,[]);
 console.log(`PASS: bundled Canon auto-load, ${total} events, marker alignment and forward motion, full MIDI practice, pressed/expected/sustain states, demo, portrait and landscape resize`);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
