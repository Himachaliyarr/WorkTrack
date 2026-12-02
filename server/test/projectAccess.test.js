import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProjectReadFilter} from '../src/policies/projectAccess.js';

test('admins can query all projects or a specific project',()=>{
  assert.deepEqual(buildProjectReadFilter({_id:'admin-1',role:'admin'}),{});
  assert.deepEqual(buildProjectReadFilter({_id:'admin-1',role:'admin'},[],'project-1'),{_id:'project-1'});
});

test('employees can only query projects for assigned clients',()=>{
  assert.deepEqual(buildProjectReadFilter({_id:'employee-1',role:'employee'},['client-1']),{
    client:{$in:['client-1']}
  });
  assert.deepEqual(buildProjectReadFilter({_id:'employee-1',role:'employee'},['client-1'],'project-1'),{
    _id:'project-1',
    client:{$in:['client-1']}
  });
});
