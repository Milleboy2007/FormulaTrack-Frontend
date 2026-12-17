import test from 'node:test';
import assert from 'node:assert/strict';
import {sample} from './fixtures.js';
import {routes} from '../src/api/index.js';
test('Les données de test séparent les courses',()=>{
 const sessions=sample(routes.sessions);
 assert.equal(new Set(sessions.map(s=>s.sessionKey)).size,sessions.length);
 for(const {sessionKey} of sessions){
  const gold=sample(routes.gold(sessionKey));
  const results=sample(routes.results(sessionKey));
  assert.equal(gold.sessionKey,sessionKey);
  assert.equal(gold.q1.length,results.length);
  assert.equal(gold.q7.pilotes.reduce((sum,p)=>sum+p.compares,0),gold.q7.compares);
  assert.equal(gold.q7.gains+gold.q7.pertes+gold.q7.sansChangement,gold.q7.compares);
  assert.equal(gold.classement.pilotes[0].positions.at(-1),1);
 }
});
