import test from 'node:test';
import assert from 'node:assert/strict';
import {getTaskActivityMessage} from '../src/taskActivity.js';

test('uses a trimmed user message when supplied',()=>{
  assert.equal(getTaskActivityMessage('  Status changed  ',{status:'completed'}),'Status changed');
});

test('creates activity labels for progress and detail changes',()=>{
  assert.equal(getTaskActivityMessage('',{status:'completed',progress:100}),'Task progress updated');
  assert.equal(getTaskActivityMessage(undefined,{title:'Updated title'}),'Task details updated');
});

test('does not create activity for an empty patch',()=>{
  assert.equal(getTaskActivityMessage('',{title:undefined,status:undefined}),null);
});
