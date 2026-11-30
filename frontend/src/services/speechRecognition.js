export function createRecognition(language, handlers={}) {
  if(typeof window==='undefined')return null;
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!Recognition)return null;
  const recognition=new Recognition();
  recognition.lang=language.recognitionLocale||language.bcp47||language.code;
  recognition.continuous=true;
  recognition.interimResults=true;
  recognition.maxAlternatives=1;
  recognition.onstart=event=>handlers.onStart?.(event);
  recognition.onresult=event=>handlers.onResult?.(event);
  recognition.onerror=event=>handlers.onError?.(event);
  recognition.onend=event=>handlers.onEnd?.(event);
  return recognition;
}
export function stopRecognition(recognition){try{recognition?.stop()}catch{try{recognition?.abort()}catch{}}}

export function createFinalTranscriptBuffer(onSubmit,delay=550){
  let pending=[],lastText='',lastAt=0,timer=null;
  const clearTimer=()=>{if(timer){clearTimeout(timer);timer=null}};
  const flush=()=>{
    clearTimer();
    const text=pending.join(' ').replace(/\s+/g,' ').trim();pending=[];
    if(text)onSubmit(text);
  };
  return {
    add(text,isFinal=true){
      if(!isFinal)return false;
      const clean=String(text||'').trim(),key=clean.toLocaleLowerCase(),now=Date.now();
      if(!key||(key===lastText&&now-lastAt<2200))return false;
      lastText=key;lastAt=now;pending.push(clean);clearTimer();timer=setTimeout(flush,delay);return true;
    },
    flush,
    clear({resetDedupe=false}={}){clearTimer();pending=[];if(resetDedupe){lastText='';lastAt=0}},
    dispose(){clearTimer();pending=[]}
  };
}
