import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorkflowItems} from '../src/workflowChecklist.js';

test('creates checklist items only for features selected on active project plans',()=>{
  const projects=[
    {_id:'project-1',title:'Website and social',plan:{name:'Growth',features:['Facebook Page Optimization','Prepare monthly report']}},
    {_id:'project-2',title:'Paid campaigns',plan:{name:'Ads',features:['Campaign setup and budget']}}
  ];
  const items=createWorkflowItems({youtube:true,googleBusinessProfile:true,metaAds:true},projects);
  assert.deepEqual(items.map(item=>item.label),['Facebook Page Optimization','Prepare monthly report','Campaign setup and budget']);
  assert.ok(items.every(item=>item.status==='pending'));
  assert.equal(items[0].projectName,'Website and social');
  assert.equal(items[0].planName,'Growth');
});

test('marks selected out-of-scope plan features N/A and preserves included features',()=>{
  const projects=[{_id:'project-1',title:'Marketing',plan:{name:'Full service',features:[
    'YouTube Channel Optimization',
    'Business details and profile',
    'Campaign setup and budget',
    'Content plan and calendar'
  ]}}];
  const items=createWorkflowItems({youtube:false,googleBusinessProfile:false,metaAds:true},projects);
  const byLabel=new Map(items.map(item=>[item.label,item]));
  assert.equal(byLabel.get('YouTube Channel Optimization').status,'na');
  assert.equal(byLabel.get('Business details and profile').status,'na');
  assert.equal(byLabel.get('Campaign setup and budget').status,'pending');
  assert.equal(byLabel.get('Content plan and calendar').status,'pending');
});

test('preserves custom plan features as workflow deliverables',()=>{
  const items=createWorkflowItems({},[{_id:'project-1',title:'Custom work',plan:{name:'Custom',features:['Monthly SEO review']}}]);
  assert.equal(items.length,1);
  assert.equal(items[0].section,'Other plan deliverables');
  assert.equal(items[0].label,'Monthly SEO review');
});
