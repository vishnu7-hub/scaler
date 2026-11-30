const SCRIPT_PATTERNS = [
  ['te', /[\u0C00-\u0C7F]/gu, 'Telugu'], ['kn', /[\u0C80-\u0CFF]/gu, 'Kannada'],
  ['ta', /[\u0B80-\u0BFF]/gu, 'Tamil'], ['ml', /[\u0D00-\u0D7F]/gu, 'Malayalam'],
  ['gu', /[\u0A80-\u0AFF]/gu, 'Gujarati'], ['pa', /[\u0A00-\u0A7F]/gu, 'Gurmukhi'],
  ['bn', /[\u0980-\u09FF]/gu, 'Bengali'], ['or', /[\u0B00-\u0B7F]/gu, 'Odia'],
  ['hi', /[\u0900-\u097F]/gu, 'Devanagari'], ['ur', /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/gu, 'Arabic'],
  ['sat', /[\u1C50-\u1C7F]/gu, 'Ol Chiki'], ['mni', /[\uABC0-\uABFF]/gu, 'Meitei Mayek'],
  ['en', /[A-Za-z]/gu, 'Latin']
];
const DEVANAGARI_GROUP = new Set(['hi','brx','doi','kok','mai','mr','ne','sa']);
const SCRIPT_LANGUAGES = { Bengali:['as','bn'], Devanagari:[...DEVANAGARI_GROUP], Arabic:['ks','sd','ur'] };
const ENGLISH_HINTS = /\b(?:english|hello|hi|how are you|what can you do|what can you help me with|please|explain|tell me|how can|what happens|when is|can you|i need|i want|my bill|income certificate|electricity bill|okay|thanks|thank you)\b/i;
const HINDI_HINTS = /\b(?:mujhe|kaise|kya|batao|kripya|samjha|hai|mera|meri)\b/i;
const DEVANAGARI_HINDI_HINTS = /(?:\u092E\u0941\u091D\u0947|\u092E\u0948\u0902|\u0939\u0948|\u0915\u094D\u092F\u093E|\u092E\u0947\u0930\u093E|\u092E\u0947\u0930\u0940|\u092C\u0924\u093E\u0907|\u0915\u0940\u091C\u093F\u090F)/u;
const DEVANAGARI_MARATHI_HINTS = /(?:\u0906\u0939\u0947|\u092E\u0932\u093E|\u0915\u0938\u0947|\u0915\u093E\u092F|\u0938\u093E\u0902\u0917\u093E)/u;
const DEVANAGARI_NEPALI_HINTS = /(?:\u091B|\u092E\u0932\u093E\u0908|\u0915\u0938\u0930\u0940|\u0917\u0930\u094D\u0928\u0941)/u;

export function detectLanguage(text, preferredCode='en') {
  const value = String(text || '').trim();
  if (!value) return { language:'', code:preferredCode, confidence:0, mixedLanguage:false, needsClarification:true, script:'Unknown' };
  const counts = SCRIPT_PATTERNS.map(([code, pattern, script]) => ({code,script,count:[...value.matchAll(new RegExp(pattern.source, 'gu'))].length})).filter(x=>x.count>0).sort((a,b)=>b.count-a.count);
  if (!counts.length) return {language:'',code:preferredCode,confidence:0,mixedLanguage:false,needsClarification:true,script:'Unknown'};
  const total=counts.reduce((sum,item)=>sum+item.count,0),top=counts[0],second=counts[1];
  const mixed=!!second&&second.count/total>=.18;
  let code=top.code,confidence=.91;
  if(top.script==='Bengali'&&/[\u09F0\u09F1]/u.test(value))code='as';
  else if(top.script==='Bengali'&&preferredCode==='as')code='as';
  if(top.script==='Arabic'&&['ks','sd'].includes(preferredCode))code=preferredCode;
  if(top.script==='Devanagari'){
    if(DEVANAGARI_GROUP.has(preferredCode)){code=preferredCode;confidence=.65}
    else if(DEVANAGARI_MARATHI_HINTS.test(value)){code='mr';confidence=.8}
    else if(DEVANAGARI_NEPALI_HINTS.test(value)){code='ne';confidence=.8}
    else if(DEVANAGARI_HINDI_HINTS.test(value)){code='hi';confidence=.86}
    else{code='hi';confidence=.48}
  }
  if(top.script==='Latin'){
    if(HINDI_HINTS.test(value)){code='hi';confidence=.79}
    else {code='en';confidence=ENGLISH_HINTS.test(value) ? .94 : (preferredCode==='en' ? .66 : .48)}
  }
  if(mixed){
    const nonLatin=counts.find(x=>x.script!=='Latin');
    if(nonLatin&&nonLatin.count>=counts.find(x=>x.script==='Latin')?.count&&nonLatin.script!==top.script)code=nonLatin.code;
  }
  return result(code,confidence,mixed,top.script);
}
function result(code,confidence,mixedLanguage,script){
  const names={en:'English',as:'Assamese',bn:'Bengali',brx:'Bodo',doi:'Dogri',gu:'Gujarati',hi:'Hindi',kn:'Kannada',ks:'Kashmiri',kok:'Konkani',mai:'Maithili',ml:'Malayalam',mni:'Manipuri',mr:'Marathi',ne:'Nepali',or:'Odia',pa:'Punjabi',sa:'Sanskrit',sat:'Santali',sd:'Sindhi',ta:'Tamil',te:'Telugu',ur:'Urdu'};
  return {language:names[code]||'',code,confidence,mixedLanguage,needsClarification:confidence<.5,script};
}
