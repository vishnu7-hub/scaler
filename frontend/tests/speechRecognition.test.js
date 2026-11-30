import test from 'node:test';
import assert from 'node:assert/strict';
import { createFinalTranscriptBuffer, createRecognition } from '../src/services/speechRecognition.js';

test('interim recognition output is never submitted',()=>{
  const submitted=[];
  const buffer=createFinalTranscriptBuffer(text=>submitted.push(text));
  buffer.add('Hello there',false);
  assert.deepEqual(submitted,[]);
  buffer.dispose();
});

test('final transcript chunks are combined and submitted once',()=>{
  const submitted=[];
  const buffer=createFinalTranscriptBuffer(text=>submitted.push(text));
  try{
    buffer.add('I want to understand');
    buffer.add('my electricity bill');
    buffer.flush();
    buffer.flush();
    assert.deepEqual(submitted,['I want to understand my electricity bill']);
  }finally{buffer.dispose()}
});

test('duplicate final recognition events are ignored',()=>{
  const submitted=[];
  const buffer=createFinalTranscriptBuffer(text=>submitted.push(text));
  try{
    buffer.add('Hello');buffer.flush();
    assert.equal(buffer.add('Hello'),false);
    buffer.flush();
    assert.deepEqual(submitted,['Hello']);
  }finally{buffer.dispose()}
});

test('recognizer uses the currently selected language locale and continuous final results',()=>{
  const prior=globalThis.window;
  class FakeRecognition{}
  globalThis.window={SpeechRecognition:FakeRecognition};
  try{
    const recognizer=createRecognition({recognitionLocale:'te-IN',bcp47:'te-IN',code:'te'});
    assert.equal(recognizer.lang,'te-IN');
    assert.equal(recognizer.continuous,true);
    assert.equal(recognizer.interimResults,true);
    if(prior===undefined)delete globalThis.window;else globalThis.window=prior;
  }catch(error){if(prior===undefined)delete globalThis.window;else globalThis.window=prior;throw error}
});
