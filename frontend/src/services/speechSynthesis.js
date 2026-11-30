let speechGeneration=0;
let activeUtterance=null;
let activeStartTimer=null;
let activePlaybackTimer=null;

function getVoices(synthesis){try{return synthesis.getVoices()||[]}catch{return []}}
function voicesReady(synthesis,timeoutMs=1200){
  const available=getVoices(synthesis);
  if(available.length)return Promise.resolve(available);
  return new Promise(resolve=>{
    let timer;
    const finish=()=>{
      clearTimeout(timer);
      try{synthesis.removeEventListener?.('voiceschanged',onChange)}catch{}
      resolve(getVoices(synthesis));
    };
    const onChange=()=>{if(getVoices(synthesis).length)finish()};
    try{synthesis.addEventListener?.('voiceschanged',onChange)}catch{}
    timer=setTimeout(finish,timeoutMs);
  });
}

export function findVoice(language,voices=globalThis.window?.speechSynthesis?.getVoices?.()||[]){
  if(!language)return null;
  const locale=(language.synthesisLocale||language.bcp47||language.code||'').toLowerCase();
  const code=(language.code||locale.split('-')[0]).toLowerCase();
  return voices.find(voice=>voice.lang.toLowerCase()===locale)
    ||voices.find(voice=>voice.lang.toLowerCase().split('-')[0]===code)
    ||null;
}

export function stopSpeaking(){
  const synthesis=globalThis.window?.speechSynthesis;
  speechGeneration++;
  clearTimeout(activeStartTimer);activeStartTimer=null;
  clearTimeout(activePlaybackTimer);activePlaybackTimer=null;
  activeUtterance=null;
  try{synthesis?.cancel()}catch{}
}

export async function speakText(text,language,{rate=1,onStart,onEnd,onError,onCancel}={}){
  const synthesis=globalThis.window?.speechSynthesis;
  const Utterance=globalThis.window?.SpeechSynthesisUtterance||globalThis.SpeechSynthesisUtterance;
  if(!synthesis||!Utterance)return false;

  stopSpeaking();
  const generation=++speechGeneration;
  const voices=await voicesReady(synthesis);
  if(generation!==speechGeneration)return false;
  const voice=findVoice(language,voices);
  if(!voice)return false;

  let started=false,settled=false,startTimer;
  let utterance;
  try{utterance=new Utterance(text)}catch(error){onError?.(error);return true}
  activeUtterance=utterance;
  utterance.voice=voice;
  utterance.lang=voice.lang;
  utterance.rate=rate;

  const current=()=>generation===speechGeneration&&activeUtterance===utterance&&!settled;
  const finish=(kind,event)=>{
    if(!current())return;
    settled=true;clearTimeout(startTimer);activeStartTimer=null;clearTimeout(activePlaybackTimer);activePlaybackTimer=null;activeUtterance=null;
    if(kind==='end')onEnd?.(event);
    else if(kind==='cancel')onCancel?.(event);
    else onError?.(event);
  };

  utterance.onstart=event=>{
    if(!current())return;
    started=true;clearTimeout(startTimer);activeStartTimer=null;
    activePlaybackTimer=setTimeout(()=>{
      if(!current())return;
      speechGeneration++;activeUtterance=null;activePlaybackTimer=null;settled=true;
      try{synthesis.cancel()}catch{}
      onError?.(new Error('Speech playback did not finish.'));
    },Math.max(15000,Math.min(120000,String(text).length*160)));
    onStart?.(event);
  };
  utterance.onend=event=>started?finish('end',event):finish('error',new Error('Speech ended before playback started.'));
  utterance.onerror=event=>{
    const reason=event?.error||'';
    if(reason==='canceled'||reason==='interrupted')finish('cancel',event);
    else finish('error',event);
  };

  startTimer=activeStartTimer=setTimeout(()=>{
    if(current()&&!started){
      speechGeneration++;activeUtterance=null;activeStartTimer=null;settled=true;
      try{synthesis.cancel()}catch{}
      onError?.(new Error('Speech playback did not start.'));
    }
  },8000);

  try{
    synthesis.speak(utterance);
    return true;
  }catch(error){
    clearTimeout(startTimer);activeStartTimer=null;
    if(current()){speechGeneration++;activeUtterance=null;settled=true;onError?.(error)}
    return true;
  }
}
