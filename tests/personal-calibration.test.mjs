import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {calibratePersonal} from '../suburi/personal-calibration.mjs';
import {detect,prepare,DEFAULTS,VERSION,migrateModel,validSettings} from '../suburi/detector.mjs';
import {AXIS_ROTATIONS,alignSamples,validAxes} from '../suburi/sensor-axes.mjs';
const templates=JSON.parse(fs.readFileSync(new URL('../suburi/templates.json',import.meta.url)));
function stationary(){
 const samples=Array.from({length:1500},(_,i)=>[i/60,0,0,0]);
 for(let n=0;n<16;n++)templates[n%2].forEach((v,i)=>{const k=90+n*78+i-30;samples[k]=[k/60,...v.map(x=>20*x)];});
 return samples;
}
test('validates proper rotations and preserves auxiliary sensor data',()=>{
 assert.equal(AXIS_ROTATIONS.length,24);assert.equal(new Set(AXIS_ROTATIONS.map(r=>r.join(','))).size,24);
 for(const bad of [[1,1,3],[1,2,-3],[0,2,3],[1.5,2,3],[1,2],null])assert.equal(validAxes(bad),false);
 assert.deepEqual(alignSamples([[0,2,3,4,99]],[-2,1,3]),[[0,-3,2,4,99]]);
 assert.equal(validSettings({...DEFAULTS,stationaryAxes:[1,2,-3]}),false);
});
test('calibration recovers rotated motion without changing the other type alignment; settings survive reload',()=>{
 const samples=alignSamples(stationary(),[2,-1,3]);
 const sessions=[{id:'swings',samples,labels:[{type:'stationary',count:16,range:[0,25]}]},{id:'rest',samples:samples.map(r=>[r[0],0,0,0]),labels:[{type:'other',count:0,range:[0,25]}]}];
 assert.equal(detect(samples,templates).stationary.length,0);
 const fit=calibratePersonal(sessions,templates,{settings:DEFAULTS},'stationary');
 assert.equal(fit.changed,true);assert.equal(fit.after,0);assert.equal(fit.settings.jumpingAxes,undefined);
 const personal=fit.learnedTemplates.stationaryTemplates||templates;
 assert.equal(detect(samples,personal,fit.settings).stationary.length,16);
 assert.equal(detect(sessions[1].samples,personal,fit.settings).events.length,0);
 const model={version:VERSION,revision:1,settings:fit.settings,...fit.learnedTemplates};assert.deepEqual(migrateModel(JSON.parse(JSON.stringify(model))),model);
 const second=calibratePersonal(sessions,templates,model,'stationary');assert.equal(second.changed,false);assert.deepEqual(second.settings,fit.settings);
 const old={...model,version:'suburi-1.4.0'};assert.deepEqual(migrateModel(old).settings,model.settings);
});
test('jump alignment corrects counts and plotted peak signal without rotating stationary scores',()=>{
 const samples=Array.from({length:492},(_,i)=>[i/60,24*Math.sin(2*Math.PI*i/60/.82),0,0]);
 const sessions=[{id:'jump',samples,labels:[{type:'jumping',count:10,range:[0,8.2]}]}];
 assert.equal(detect(samples,templates).jumping.length,0);
 const fit=calibratePersonal(sessions,templates,{settings:DEFAULTS},'jumping');
 assert.equal(fit.after,0);assert.equal(detect(samples,templates,fit.settings).jumping.length,10);assert.equal(fit.settings.stationaryAxes,undefined);
 const before=prepare(samples,templates),after=prepare(samples,templates,null,fit.settings);
 assert.deepEqual(after[0].scores,before[0].scores);assert.deepEqual(after[0].rows,before[0].rows);assert.notDeepEqual(after[0].negativeY,before[0].negativeY);
});
test('a contradictory negative example prevents a count-fitting rotation from introducing false positives',()=>{
 const samples=Array.from({length:492},(_,i)=>[i/60,24*Math.sin(2*Math.PI*i/60/.82),0,0]);
 const sessions=[{id:'positive',samples,labels:[{type:'jumping',count:10,range:[0,8.2]}]},{id:'negative',samples,labels:[{type:'other',count:0,range:[0,8.2]}]}];
 const fit=calibratePersonal(sessions,templates,{settings:DEFAULTS},'jumping');
 assert.equal(fit.changed,false);assert.equal(fit.after,10);assert.deepEqual(fit.settings,DEFAULTS);
});
