import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createApp} from '../src/app.js';

async function withServer(run){
  const server=createApp().listen(0,'127.0.0.1');
  await once(server,'listening');
  try{
    await run(`http://127.0.0.1:${server.address().port}`);
  }finally{
    const closed=once(server,'close');
    server.close();
    await closed;
  }
}

test('serves the API root as JSON',()=>withServer(async baseUrl=>{
  const response=await fetch(baseUrl);
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{message:'WorkTrack API'});
}));

test('returns a JSON 404 for unknown routes',()=>withServer(async baseUrl=>{
  const response=await fetch(`${baseUrl}/api/unknown`);
  assert.equal(response.status,404);
  assert.deepEqual(await response.json(),{message:'Route not found'});
}));

test('returns a client error for malformed JSON',()=>withServer(async baseUrl=>{
  const originalError=console.error;
  console.error=()=>{};
  try{
    const response=await fetch(`${baseUrl}/api/auth/login`,{
      method:'POST',
      headers:{'content-type':'application/json'},
      body:'{'
    });
    assert.equal(response.status,400);
    assert.deepEqual(await response.json(),{message:'Invalid JSON request'});
  }finally{
    console.error=originalError;
  }
}));

test('disables public registration in production even if explicitly enabled',()=>withServer(async baseUrl=>{
  const previousNodeEnv=process.env.NODE_ENV;
  const previousRegistration=process.env.ALLOW_PUBLIC_REGISTRATION;
  process.env.NODE_ENV='production';
  process.env.ALLOW_PUBLIC_REGISTRATION='true';
  try{
    const response=await fetch(`${baseUrl}/api/auth/register`,{
      method:'POST',
      headers:{'content-type':'application/json'},
      body:JSON.stringify({name:'Test Employee',email:'employee@example.com',password:'correct-horse'})
    });
    assert.equal(response.status,403);
    assert.deepEqual(await response.json(),{message:'Public registration is disabled'});
  }finally{
    if(previousNodeEnv===undefined)delete process.env.NODE_ENV;
    else process.env.NODE_ENV=previousNodeEnv;
    if(previousRegistration===undefined)delete process.env.ALLOW_PUBLIC_REGISTRATION;
    else process.env.ALLOW_PUBLIC_REGISTRATION=previousRegistration;
  }
}));
