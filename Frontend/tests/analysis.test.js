import test from 'node:test';
import assert from 'node:assert/strict';
import { lapStats, lapTrace, sortResults, resultGap, fmt } from '../src/lib/analysis.js';
import { routes, array } from '../src/api/index.js';

test('threshold includes 0.500 exactly, gaps break streaks, missing values stay missing', () => {
  const laps=[90,90.5,91,90.2,null,90.1,90.3].map((time,i)=>({driverKey:'a',lapTime:time,lapNumber:i+1,isCleanLap:i!==1}));
  const s=lapStats(laps,'a',1,7,.5,false);
  assert.equal(s.best,90);
  assert.equal(s.valid.length,6);
  assert.equal(s.count,5);
  assert.equal(s.streak,2);
  assert.equal(lapStats(laps,'a',1,2,.5,true).valid.length,1);
  assert.equal(lapStats(laps,'b',1,7,.5,false).pct,null);
  assert.equal(fmt(null),'—');
  assert.equal(lapTrace(s,{valid:[{lapNumber:2,lapTime:91}]}).find(x=>x.tour===2).b,91);
});
test('results sort non-classified drivers last and retain lapped status', () => {
  assert.deepEqual(sortResults([{position:null},{position:2},{position:1}]).map(r=>r.position),[1,2,null]);
  assert.equal(resultGap({position:4,lapsBehind:1} ),'+1 tour(s)');
  assert.equal(resultGap({position:2,gapToLeader:null}),'—');
});
test('paths match the latest NestJS controllers', () => {
  assert.equal(routes.sessions,'/api/v1/sessions?type=Race');
  assert.equal(routes.gold(9896),'/api/v1/sessions/9896/gold');
  assert.equal(routes.results(9896),'/api/v1/sessions/9896/resultats');
  assert.equal(routes.summary(9896),'/api/v1/sessions/9896/resume');
  assert.deepEqual(array({data:[1]}),[1]);
});
