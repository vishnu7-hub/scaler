import test from 'node:test';
import assert from 'node:assert/strict';
import { detectLanguage } from '../src/services/languageDetection.js';
import { languages } from '../src/config/languages.js';
import { detectLanguageSwitch,detectVoiceCommand } from '../src/services/commandDetection.js';
import { demoAnswer } from '../src/services/aiService.js';
import { selectedLanguage } from '../src/config/languages.js';

test('central catalog contains 23 script-aware languages and RTL locales',()=>{
  assert.equal(languages.length,23);
  assert.ok(languages.every(language=>language.script&&language.bcp47&&language.textSupported));
  assert.deepEqual(languages.filter(language=>language.direction==='rtl').map(language=>language.code),['ks','sd','ur']);
});

test('detects Telugu script independently of the selected language',()=>{
  assert.equal(detectLanguage('నాకు కరెంట్ బిల్లు ఎంత వచ్చింది?','en').code,'te');
});
test('switches from Telugu preference to clear English speech',()=>{
  assert.equal(detectLanguage('Okay, how can I pay it?','te').code,'en');
});
test('detects Hindi written in Devanagari',()=>{
  assert.equal(detectLanguage('मुझे आय प्रमाण पत्र बनवाना है।','en').code,'hi');
});
test('asks before guessing among shared Devanagari languages',()=>{
  assert.equal(detectLanguage('सर्वे भवन्तु सुखिनः','en').needsClarification,true);
});
test('marks mixed-script utterances',()=>{
  const result=detectLanguage('నాకు bill వచ్చింది?','en');
  assert.equal(result.code,'te');assert.equal(result.mixedLanguage,true);
});
test('requests clarification for uncertain transliteration',()=>{
  assert.equal(detectLanguage('namaskaram ela unnaru','te').needsClarification,true);
});
test('recognizes common spoken navigation and session commands',()=>{
  assert.equal(detectVoiceCommand('End conversation'),'end');
  assert.equal(detectVoiceCommand('Explain my bill'),'bill');
  assert.equal(detectVoiceCommand('Stop speaking'),'stop-speaking');
  assert.equal(detectVoiceCommand('What can you do?'),null);
});

test('detects spoken language changes for all languages in the catalog',()=>{
  for(const language of languages){
    assert.equal(detectLanguageSwitch(`Change your language to ${language.name}`)?.code,language.code);
    assert.equal(detectLanguageSwitch(`Switch to ${language.name}`)?.code,language.code);
  }
  assert.equal(detectLanguageSwitch('Explain my electricity bill'),null);
});

test('answers greetings and capability questions without the generic fallback',()=>{
  const greeting=demoAnswer('Hello, how are you?',selectedLanguage('en'));
  assert.match(greeting.answer,/Hello! I'm JANASETU/);
  const capabilities=demoAnswer('What can you do?',selectedLanguage('en'));
  assert.equal(capabilities.detected_intent,'capabilities');
  assert.match(capabilities.answer,/explain bills/);
  const certificate=demoAnswer('I want an income certificate',selectedLanguage('en'));
  assert.equal(certificate.detected_intent,'certificate');
  assert.match(certificate.answer,/Requirements differ by state/);
});

test('answers bill follow-ups from recent conversation context',()=>{
  const reply=demoAnswer('What happens if I pay late?',selectedLanguage('en'),[
    {role:'user',content:'I want to understand my electricity bill.'},
    {role:'assistant',content:'Would you like a sample bill or to upload one?'}
  ]);
  assert.equal(reply.detected_intent,'bill_follow_up');
  assert.match(reply.answer,/Late payment charges/);
});

test('detects an English turn after Telugu preference and returns Telugu for Telugu greeting',()=>{
  assert.equal(detectLanguage('Hello, how are you?','te').code,'en');
  const reply=demoAnswer('మీరు ఎలా ఉన్నారు?',selectedLanguage('te'));
  assert.equal(reply.response_language_code,'te-IN');
  assert.match(reply.answer,/నేను బాగున్నాను/);
});
