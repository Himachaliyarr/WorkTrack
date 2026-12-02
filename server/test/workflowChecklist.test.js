import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorkflowItems} from '../src/workflowChecklist.js';

test('creates pending checklist items for included services',()=>{
  const items=createWorkflowItems({youtube:true,googleBusinessProfile:true,metaAds:true});
  assert.ok(items.length>0);
  assert.ok(items.every(item=>item.status==='pending'));
});

test('marks excluded services N/A without affecting included work',()=>{
  const items=createWorkflowItems({youtube:false,googleBusinessProfile:false,metaAds:true});
  const byKey=new Map(items.map(item=>[item.key,item.status]));
  assert.equal(byKey.get('youtubeProfile'),'na');
  assert.equal(byKey.get('gbpInformation'),'na');
  assert.equal(byKey.get('adsSetup'),'pending');
  assert.equal(byKey.get('contentCalendar'),'pending');
});
