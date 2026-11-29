import {templateTrial} from './hayasuburi-trial.mjs?v=1.8.0';
import {detect,prepare} from './detector.mjs?v=1.8.0';
import {calibratePersonal} from './personal-calibration.mjs?v=1.8.0';
import {alignSamples} from './sensor-axes.mjs?v=1.8.0';
self.onmessage=({data:m})=>{try{
 const templates=m.model?.stationaryTemplates||m.templates;let result;
 if(m.action==='prepare')result={segments:prepare(m.samples,templates,null,m.model?.settings),trial:templateTrial(alignSamples(m.samples,m.model?.settings?.jumpingAxes),m.model?.hayasuburiTemplate)};
 else if(m.action==='calibrate')result=calibratePersonal(m.sessions,m.templates,{...m.model,settings:m.settings},m.type);
 else result=detect(m.samples,templates,m.settings);
 self.postMessage({id:m.id,result});
}catch(e){self.postMessage({id:m.id,error:e.message});}};
