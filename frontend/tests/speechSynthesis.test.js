import test from 'node:test';
import assert from 'node:assert/strict';
import { findVoice, speakText, stopSpeaking } from '../src/services/speechSynthesis.js';

const english={code:'en',synthesisLocale:'en-IN',bcp47:'en-IN'};
function installSpeech(voices=[{name:'English',lang:'en-IN'}]){
  const utterances=[];let voicesChanged=null;
  const synthesis={
    getVoices:()=>voices,
    addEventListener:(name,callback)=>{if(name==='voiceschanged')voicesChanged=callback},
    removeEventListener:()=>{},
    cancel:()=>{},
    speak:utterance=>utterances.push(utterance)
  };
  const prior=globalThis.window;
  globalThis.window={speechSynthesis:synthesis,SpeechSynthesisUtterance:class{constructor(text){this.text=text}}};
  return {utterances,setVoices:next=>{voices=next;voicesChanged?.()},restore:()=>{stopSpeaking();if(prior===undefined)delete globalThis.window;else globalThis.window=prior}};
}

test('selects a voice by locale and language fallback',()=>{
  const voices=[{name:'US English',lang:'en-US'},{name:'Telugu',lang:'te-IN'}];
  assert.equal(findVoice(english,voices),voices[0]);
  assert.equal(findVoice({code:'te',synthesisLocale:'te-IN'},voices),voices[1]);
  assert.equal(findVoice({code:'hi',synthesisLocale:'hi-IN'},voices),null);
});

test('does not signal speaking until the browser emits start, then completes normally',async()=>{
  const fake=installSpeech();
  try{
    let started=0,ended=0;
    assert.equal(await speakText('Hello',english,{onStart:()=>started++,onEnd:()=>ended++}),true);
    assert.equal(started,0);
    fake.utterances[0].onstart({});
    assert.equal(started,1);
    fake.utterances[0].onend({});
    assert.equal(ended,1);
  }finally{fake.restore()}
});

test('waits for voiceschanged before resolving a voice',async()=>{
  const fake=installSpeech([]);
  try{
    const result=speakText('Hello',english);
    fake.setVoices([{name:'English',lang:'en-IN'}]);
    assert.equal(await result,true);
    assert.equal(fake.utterances.length,1);
    fake.utterances[0].onstart({});fake.utterances[0].onend({});
  }finally{fake.restore()}
});

test('intentional cancellation does not become a playback error',async()=>{
  const fake=installSpeech();
  try{
    let canceled=0,errors=0;
    await speakText('Hello',english,{onCancel:()=>canceled++,onError:()=>errors++});
    const utterance=fake.utterances[0];
    stopSpeaking();
    utterance.onerror({error:'interrupted'});
    assert.equal(canceled,0);
    assert.equal(errors,0);
  }finally{fake.restore()}
});

test('does not claim speaking when no matching voice exists',async()=>{
  const fake=installSpeech();
  try{
    let started=0;
    assert.equal(await speakText('నమస్కారం',{code:'te',synthesisLocale:'te-IN'},{onStart:()=>started++}),false);
    assert.equal(started,0);
    assert.equal(fake.utterances.length,0);
  }finally{fake.restore()}
});

test('reports browser playback errors separately from cancellation',async()=>{
  const fake=installSpeech();
  try{
    let errors=0,ended=0;
    await speakText('Hello',english,{onError:()=>errors++,onEnd:()=>ended++});
    fake.utterances[0].onerror({error:'not-allowed'});
    assert.equal(errors,1);
    assert.equal(ended,0);
  }finally{fake.restore()}
});
