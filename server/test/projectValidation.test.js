import test from 'node:test';
import assert from 'node:assert/strict';
import {filterValidProjectClientIds,isValidProjectClientId} from '../src/projectValidation.js';

test('accepts MongoDB ObjectId strings for project clients',()=>{
  assert.equal(isValidProjectClientId('507f1f77bcf86cd799439011'),true);
});

test('rejects missing and null-like project client values',()=>{
  for(const value of [undefined,null,'','null','undefined','not-an-object-id']){
    assert.equal(isValidProjectClientId(value),false);
  }
});

test('filters invalid and duplicate client references before project queries',()=>{
  assert.deepEqual(filterValidProjectClientIds([
    'null',
    '507f1f77bcf86cd799439011',
    '507f1f77bcf86cd799439011',
    'not-an-object-id'
  ]),['507f1f77bcf86cd799439011']);
});
