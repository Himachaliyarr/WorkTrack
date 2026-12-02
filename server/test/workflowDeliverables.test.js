import test from 'node:test';
import assert from 'node:assert/strict';
import {Client} from '../src/models.js';
import {createWorkflowDeliverables,updateWorkflowDeliverables} from '../src/workflowDeliverables.js';

test('creates monthly deliverables from client targets with zero completed counts',()=>{
  const deliverables=createWorkflowDeliverables({reels:8,carousel:4,stories:15});
  assert.deepEqual(deliverables.reels,{planned:8,completed:0});
  assert.deepEqual(deliverables.carousel,{planned:4,completed:0});
  assert.deepEqual(deliverables.stories,{planned:15,completed:0});
  assert.deepEqual(deliverables.gmbPosts,{planned:0,completed:0});
});

test('updates selected deliverable counts without resetting other values',()=>{
  const current=createWorkflowDeliverables({reels:8,carousel:4});
  current.reels.completed=5;
  const result=updateWorkflowDeliverables(current,{reels:{completed:'6'},carousel:{planned:5}});
  assert.equal(result.error,undefined);
  assert.deepEqual(result.deliverables.reels,{planned:8,completed:6});
  assert.deepEqual(result.deliverables.carousel,{planned:5,completed:0});
});

test('rejects invalid counts and unknown deliverables',()=>{
  assert.match(updateWorkflowDeliverables({}, {reels:{completed:-1}}).error,/non-negative whole number/);
  assert.match(updateWorkflowDeliverables({}, {stories:{planned:1.5}}).error,/non-negative whole number/);
  assert.match(updateWorkflowDeliverables({}, {posts:{planned:1}}).error,/Unknown deliverable/);
});

test('validates client delivery day and monthly targets as whole numbers',async()=>{
  const validClient=new Client({companyName:'Example Client',workflow:{deliveryDay:23,monthlyTargets:{reels:8}}});
  await validClient.validate();

  const invalidClient=new Client({companyName:'Example Client',workflow:{deliveryDay:32,monthlyTargets:{reels:1.5}}});
  await assert.rejects(invalidClient.validate());
});
