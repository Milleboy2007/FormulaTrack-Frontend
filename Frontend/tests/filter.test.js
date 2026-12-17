import test from 'node:test';
import assert from 'node:assert/strict';
import {raceUrl} from '../src/lib/atlas.js';
const src='https://charts.mongodb.com/app/embed/dashboards?id=test&theme=dark';
test('Session numérique, sans perte des options Atlas',()=>{
 const url=new URL(raceUrl(src,11731));
 assert.equal(url.searchParams.get('theme'),'dark');
 assert.deepEqual(JSON.parse(url.searchParams.get('filter')),{sessionKey:11731});
 assert.equal(raceUrl(src,null),src);
});
test('Respect du filtre préexistant',()=>{
 const url=new URL(raceUrl(src+'&filter='+encodeURIComponent('{"year":2026}'),11731));
 assert.deepEqual(JSON.parse(url.searchParams.get('filter')),{$and:[{year:2026},{sessionKey:11731}]});
});
