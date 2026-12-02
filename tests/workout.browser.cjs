// Start a static server at WORKOUT_BASE_URL (default http://127.0.0.1:3000).
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const context=await browser.newContext({viewport:{width:360,height:800},reducedMotion:'reduce'});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const base=process.env.WORKOUT_BASE_URL||'http://127.0.0.1:3000';
 await page.clock.install();await page.goto(`${base}/workout/`);
 await page.evaluate(()=>navigator.serviceWorker.ready);
 await page.locator('#sound').uncheck();
 assert.equal(await page.locator('#remaining').innerText(),'08:23');assert.equal(await page.locator('#routine li').count(),12);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.screenshot({path:'/tmp/workout-ready.png',fullPage:true});
 await page.locator('#start').click();await page.clock.runFor(18100);
 assert.equal(await page.locator('#exercise').innerText(),'Jumping jacks');
 assert.ok((await page.locator('#navigation').boundingBox()).y+(await page.locator('#navigation').boundingBox()).height<=800);
 await page.clock.runFor(5000);await page.locator('#toggle').click();const paused=await page.locator('#remaining').innerText();
 await page.clock.runFor(10000);assert.equal(await page.locator('#remaining').innerText(),paused);
 await page.locator('#forward').click();assert.equal(await page.locator('#exercise').innerText(),'Wall sit');assert.equal(await page.locator('#toggle').innerText(),'Resume');
 await page.locator('#previous').click();assert.equal(await page.locator('#exercise').innerText(),'Jumping jacks');
 await page.reload();assert.equal(await page.locator('#toggle').innerText(),'Resume');
 await page.locator('#sound').uncheck();
 for(let i=0;i<11;i++)await page.locator('#forward').click();
 assert.equal(await page.locator('#exercise').innerText(),'Side plank');assert.equal(await page.locator('#remaining').innerText(),'00:20');
 assert.match(await page.locator('#instruction').innerText(),/^Right/);
 await page.locator('#toggle').click();await page.clock.runFor(20100);
 assert.equal(await page.locator('#exercise').innerText(),'Change sides');
 assert.equal(await page.locator('#remaining').innerText(),'00:05');
 await page.locator('#toggle').click();await page.clock.runFor(10000);assert.equal(await page.locator('#remaining').innerText(),'00:05');
 await page.reload();await page.locator('#sound').uncheck();assert.equal(await page.locator('#exercise').innerText(),'Change sides');
 await page.locator('#toggle').click();await page.clock.runFor(5000);
 assert.match(await page.locator('#instruction').innerText(),/^Left/);assert.equal(await page.locator('#remaining').innerText(),'00:20');
 await page.screenshot({path:'/tmp/workout-active.png',fullPage:true});
 await page.clock.runFor(20100);await page.locator('#history-tab').click();
 assert.match(await page.locator('#history-list').innerText(),/Partial practice/);
 assert.match(await page.locator('#history-list').innerText(),/1\/12 exercises finished/);
 const download=page.waitForEvent('download');await page.locator('#export').click();const file=await download;assert.match(file.suggestedFilename(),/workout-history/);
 await page.reload();await page.locator('#history-tab').click();assert.equal(await page.locator('.history-item').count(),1);
 await context.setOffline(true);await page.reload();assert.equal(await page.locator('#routine li').count(),12);await context.setOffline(false);
 // Complete a second session using clock advancement through every interval.
 await page.locator('#sound').uncheck();await page.locator('#start').click();await page.clock.runFor(503100);
 await page.locator('#history-tab').click();assert.match(await page.locator('.history-item').first().innerText(),/Completed/);
 await page.screenshot({path:'/tmp/workout-history.png',fullPage:true});
 // Hiding the document must pause; resuming is always explicit.
 await page.locator('#practice-tab').click();await page.locator('#start').click();await page.clock.runFor(1000);
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
 assert.equal(await page.locator('#toggle').innerText(),'Resume');
 await page.evaluate(()=>{delete document.hidden;});
 // Corrupt history is preserved, never overwritten by a new practice.
 await page.addInitScript(()=>localStorage.setItem('phoneapps-workout-v1','broken'));
 await page.reload();assert.equal(await page.locator('#storage-warning').isVisible(),true);
 await page.locator('#sound').uncheck();await page.locator('#start').click();await page.locator('#finish').click();
 assert.equal(await page.evaluate(()=>localStorage.getItem('phoneapps-workout-v1')),'broken');
 await page.setViewportSize({width:320,height:740});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.deepEqual(errors,[]);await browser.close();console.log('PASS: phone layout, pause/navigation, reload, side switch, partial/complete history, export, offline, visibility and corrupt storage');
})().catch(error=>{console.error(error);process.exit(1)});
