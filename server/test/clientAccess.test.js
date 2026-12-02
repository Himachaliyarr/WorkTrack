import test from 'node:test';
import assert from 'node:assert/strict';
import {buildClientReadFilter} from '../src/policies/clientAccess.js';

test('admins can query all clients or a specific client',()=>{
  assert.deepEqual(buildClientReadFilter({_id:'admin-1',role:'admin'}),{});
  assert.deepEqual(buildClientReadFilter({_id:'admin-1',role:'admin'},'client-1'),{_id:'client-1'});
});

test('employees can only query clients assigned to them',()=>{
  assert.deepEqual(buildClientReadFilter({_id:'employee-1',role:'employee'}),{accountManager:'employee-1'});
  assert.deepEqual(buildClientReadFilter({_id:'employee-1',role:'employee'},'client-1'),{
    _id:'client-1',
    accountManager:'employee-1'
  });
});
