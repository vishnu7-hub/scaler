import React,{useCallback,useEffect,useRef,useState}from'react';
import{AudioLines,Check,ChevronRight,FileCheck2,Keyboard,Mic,MicOff,Pause,Play,RotateCcw,ShieldCheck,Square,Volume2,VolumeX,Zap}from'lucide-react';
import{languages,selectedLanguage}from'../config/languages';
import{detectLanguage}from'../services/languageDetection';
import{detectLanguageSwitch,detectVoiceCommand}from'../services/commandDetection';
import{createFinalTranscriptBuffer,createRecognition,stopRecognition}from'../services/speechRecognition';
import{speakText,stopSpeaking}from'../services/speechSynthesis';

const COPY={idle:'Hello! How can I help you today?',listening:'I’m listening…',processing:'Understanding your request…',speaking:'Here’s what I found.',error:'Something went wrong. Let’s try again.',stopped:'Conversation ended.'};

export default function AssistantHome({languageCode='en',responseLanguageCode=languageCode,responseLanguageLocked=false,messages=[],activity=[],onUtterance,onLanguageDetected,onResponseLanguageChange,onLocalVoiceTurn,onNavigate,onOpenLanguage,onNotice,voiceOn=true,slow=false,setSlow=()=>{},openBill}){
 const lang=selectedLanguage(languageCode),[phase,setPhaseState]=useState('idle'),[active,setActive]=useState(false),[transcript,setTranscript]=useState(''),[text,setText]=useState(''),[showText,setShowText]=useState(false),[error,setError]=useState(''),[voiceFallback,setVoiceFallback]=useState(''),[recognizedLabel,setRecognizedLabel]=useState('');
 const recognitionRef=useRef(null),stoppingRecognitionRef=useRef(null),recognitionStartTimerRef=useRef(null),activeRef=useRef(false),phaseRef=useRef('idle'),languageRef=useRef(lang),restartTimer=useRef(null),retryCount=useRef(0),processRef=useRef(null),speechBufferRef=useRef(null),speechRequestRef=useRef(0),speechTextRef=useRef(''),latestAnswerRef=useRef(null),slowRef=useRef(slow),busyRef=useRef(false);
 if(!speechBufferRef.current)speechBufferRef.current=createFinalTranscriptBuffer(value=>processRef.current?.(value));
 languageRef.current=lang;slowRef.current=slow;
 const setPhase=useCallback(next=>{phaseRef.current=next;setPhaseState(next)},[]);
 const retireRecognition=useCallback(()=>{const current=recognitionRef.current;if(!current)return;recognitionRef.current=null;stoppingRecognitionRef.current=current;stopRecognition(current)},[]);
 const latestUser=[...messages].reverse().find(message=>message.role==='user');
 const latestAssistant=[...messages].reverse().find(message=>message.role==='assistant');
 useEffect(()=>{latestAnswerRef.current=latestAssistant||null},[latestAssistant?.text,latestAssistant?.source]);

 const cleanup=useCallback(()=>{
  activeRef.current=false;setActive(false);busyRef.current=false;
  if(restartTimer.current){clearTimeout(restartTimer.current);restartTimer.current=null}
  if(recognitionStartTimerRef.current){clearTimeout(recognitionStartTimerRef.current);recognitionStartTimerRef.current=null}
  speechBufferRef.current?.dispose();speechRequestRef.current++;
  retireRecognition();stopSpeaking();speechTextRef.current='';
 },[retireRecognition]);
 const endConversation=useCallback((message='')=>{cleanup();setTranscript('');setPhase('stopped');setError('');if(message)setRecognizedLabel(message)},[cleanup,setPhase]);

 const speakAnswer=useCallback(async(answer,code)=>{
  const target=selectedLanguage(code||languageRef.current.code);
  const request=++speechRequestRef.current;
  const resumeListening=()=>{if(request!==speechRequestRef.current)return;speechTextRef.current='';setPhase(activeRef.current?'listening':'idle');if(activeRef.current)scheduleRecognitionRef.current?.(250)};
  if(!voiceOn){resumeListening();return}
  if(restartTimer.current){clearTimeout(restartTimer.current);restartTimer.current=null}
  speechBufferRef.current?.clear();
  if(activeRef.current)retireRecognition();
  speechTextRef.current=answer;setVoiceFallback('');setPhase('processing');
  const accepted=await speakText(answer,target,{rate:slowRef.current?.78:1,
   onStart:()=>{if(request===speechRequestRef.current)setPhase('speaking')},
   onEnd:resumeListening,
   onCancel:resumeListening,
   onError:()=>{if(request!==speechRequestRef.current)return;setVoiceFallback(`Speech playback failed for ${target.name}. The answer is available as text.`);resumeListening()}
  });
  if(!accepted&&request===speechRequestRef.current){setVoiceFallback(`This browser has no working ${target.name} speech voice. The answer is available as text.`);resumeListening()}
 },[retireRecognition,setPhase,voiceOn]);

 const processUtterance=useCallback(async(finalText)=>{
  const clean=finalText.trim();if(!clean||busyRef.current)return;
  setTranscript(clean);setError('');setPhase('processing');busyRef.current=true;retryCount.current=0;retireRecognition();
  const switchTarget=detectLanguageSwitch(clean);
  const detected=detectLanguage(clean,languageRef.current.code);
  const sourceCode=detected.needsClarification?languageRef.current.code:detected.code;
  if(detected.needsClarification&&!switchTarget){busyRef.current=false;setError('Please choose a language or try saying that again.');setPhase('error');return}
  if(switchTarget){const source=selectedLanguage(sourceCode);onResponseLanguageChange?.(switchTarget.code);const answer=`Okay, I’ll respond in ${switchTarget.name} from now on. Browser voice input is set to ${source.name}; select ${switchTarget.name} as the listening language if it doesn’t transcribe it.`;setRecognizedLabel(source.name);onLanguageDetected?.(sourceCode);onLocalVoiceTurn?.(clean,answer,sourceCode);busyRef.current=false;speakAnswer(answer,sourceCode);return}
  if(detected.needsClarification){busyRef.current=false;setError('I couldn’t confidently identify the language. Please choose a language or try saying that again.');setPhase('error');return}
  setRecognizedLabel(`${detected.language}${detected.mixedLanguage?' · mixed-language speech':''}`);onLanguageDetected?.(detected.code);
  const command=detectVoiceCommand(clean);
  if(command){
   busyRef.current=false;
   if(command==='end'){endConversation('Conversation ended by voice command.');return}
   if(command==='stop-speaking'){speechRequestRef.current++;stopSpeaking();speechTextRef.current='';setPhase('listening');scheduleRecognitionRef.current?.(250);return}
   if(command==='repeat'){const previous=latestAnswerRef.current;if(previous){speakAnswer(previous.text,previous.response_language_code||languageRef.current.code)}else{setError('There is no answer to repeat yet.');setPhase('listening');scheduleRecognitionRef.current?.(350)}return}
   if(command==='slow'){setSlow(value=>!value);setPhase('listening');scheduleRecognitionRef.current?.(350);return}
   endConversation();
   if(command==='home')onNavigate?.('home');else if(command==='bill')openBill?.();else if(command==='certificate')onNavigate?.('certificates');else if(command==='language')onOpenLanguage?.();else if(command==='help')onNavigate?.('help');
   setRecognizedLabel(`Opening ${command==='certificate'?'certificate guidance':command==='bill'?'bill explainer':command}.`);return;
  }
  try{
   const preferredCode=responseLanguageLocked?responseLanguageCode:sourceCode;
   const reply=await onUtterance(clean,sourceCode,preferredCode);
   busyRef.current=false;
   if(!activeRef.current)return;
   if(!reply?.answer){setError('I couldn’t get an answer just now. You can try again.');setPhase('error');return}
   speakAnswer(reply.answer,reply.languageCode||detected.code);
  }catch{
   busyRef.current=false;setError('The connection was interrupted. Your conversation is still here; please try again.');setPhase('error');
  }
 },[endConversation,onLanguageDetected,onLocalVoiceTurn,onNavigate,onOpenLanguage,onResponseLanguageChange,onUtterance,openBill,retireRecognition,responseLanguageCode,responseLanguageLocked,setPhase,setSlow,speakAnswer]);

 processRef.current=processUtterance;
 const startRecognitionRef=useRef(null),scheduleRecognitionRef=useRef(null);
 const startRecognition=useCallback(()=>{
  if(!activeRef.current||busyRef.current||recognitionRef.current)return;
  if(stoppingRecognitionRef.current){scheduleRecognitionRef.current?.(250);return}
  if(!(window.SpeechRecognition||window.webkitSpeechRecognition)){activeRef.current=false;setActive(false);setError('Voice input is not available in this browser. You can type your message instead.');setPhase('error');setShowText(true);return}
  let recognitionStarted=false;
  const recognition=createRecognition(languageRef.current,{onStart:()=>{
   if(recognitionRef.current!==recognition)return;
   recognitionStarted=true;
   if(recognitionStartTimerRef.current){clearTimeout(recognitionStartTimerRef.current);recognitionStartTimerRef.current=null}
   if(activeRef.current)setPhase('listening');
  },onResult:event=>{
   if(recognitionRef.current!==recognition||!activeRef.current)return;
   let interim='';
   for(let index=event.resultIndex;index<event.results.length;index++){
    const result=event.results[index],spoken=result[0]?.transcript||'';
    if(result.isFinal)speechBufferRef.current?.add(spoken);
    else interim+=spoken;
   }
   if(interim&&phaseRef.current!=='processing'){retryCount.current=0;setTranscript(interim)}
   if(busyRef.current)speechBufferRef.current?.clear();
  },onError:event=>{
   if(!activeRef.current||recognitionRef.current!==recognition)return;
   if(event.error==='no-speech'||event.error==='aborted')return;
   speechBufferRef.current?.clear();
   if(recognitionStartTimerRef.current){clearTimeout(recognitionStartTimerRef.current);recognitionStartTimerRef.current=null}
   if(recognitionRef.current===recognition)retireRecognition();
   activeRef.current=false;setActive(false);setError(event.error==='not-allowed'?'Microphone access is blocked. Allow microphone access for this site, or use text instead.':event.error==='audio-capture'?'No microphone was found. Connect a microphone or type instead.':'Voice recognition stopped. You can retry or use text instead.');setPhase('error');
  },onEnd:()=>{
   const ownsRecognition=recognitionRef.current===recognition||stoppingRecognitionRef.current===recognition;
   if(recognitionRef.current===recognition){
    if(recognitionStartTimerRef.current){clearTimeout(recognitionStartTimerRef.current);recognitionStartTimerRef.current=null}
    recognitionRef.current=null;
   }
   if(stoppingRecognitionRef.current===recognition)stoppingRecognitionRef.current=null;
   if(ownsRecognition){
    speechBufferRef.current?.flush();
   }
   if(activeRef.current&&!recognitionRef.current&&!stoppingRecognitionRef.current&&phaseRef.current==='listening')scheduleRecognitionRef.current?.(450);
  }});
  if(!recognition){activeRef.current=false;setActive(false);setError('Voice input is not available in this browser. You can type your message instead.');setPhase('error');setShowText(true);return}
  recognitionRef.current=recognition;
  try{
   recognitionStartTimerRef.current=setTimeout(()=>{
    if(!recognitionStarted&&recognitionRef.current===recognition&&activeRef.current){retireRecognition();activeRef.current=false;setActive(false);setError('The microphone did not become ready. Please retry or type instead.');setPhase('error')}
    recognitionStartTimerRef.current=null;
   },2200);
   recognition.start();
  }catch{if(recognitionStartTimerRef.current){clearTimeout(recognitionStartTimerRef.current);recognitionStartTimerRef.current=null}recognitionRef.current=null;activeRef.current=false;setActive(false);setError('The microphone could not start. Please try again or type instead.');setPhase('error')}
 },[retireRecognition,setPhase]);
 startRecognitionRef.current=startRecognition;
 const scheduleRecognition=useCallback((delay=350)=>{if(!activeRef.current||busyRef.current)return;if(restartTimer.current)clearTimeout(restartTimer.current);const backoff=Math.min(450*Math.pow(2,Math.min(retryCount.current++,3)),3600);restartTimer.current=setTimeout(()=>{restartTimer.current=null;if(activeRef.current&&!recognitionRef.current)startRecognitionRef.current?.()},Math.max(delay,backoff))},[]);scheduleRecognitionRef.current=scheduleRecognition;
 useEffect(()=>{if(activeRef.current&&phaseRef.current==='listening'&&recognitionRef.current){retireRecognition();scheduleRecognition(250)}},[lang.code,retireRecognition,scheduleRecognition]);

 const startConversation=()=>{
  speechBufferRef.current?.clear({resetDedupe:true});
  setError('');setVoiceFallback('');setTranscript('');setRecognizedLabel('');retryCount.current=0;busyRef.current=false;activeRef.current=true;setActive(true);setPhase('listening');startRecognition();
 };
 const interrupt=()=>{speechRequestRef.current++;stopSpeaking();speechTextRef.current='';setVoiceFallback('');activeRef.current=true;setActive(true);setPhase('listening');if(!recognitionRef.current)startRecognition()};
 const stopPlayback=()=>{speechRequestRef.current++;stopSpeaking();speechTextRef.current='';if(activeRef.current){setPhase('listening');scheduleRecognition(250)}else setPhase('idle')};
 const end=()=>endConversation();
 useEffect(()=>()=>cleanup(),[cleanup]);
 const submitTyped=event=>{event.preventDefault();const message=text.trim();if(!message||busyRef.current)return;setText('');processUtterance(message)};
 const status=phase;

 return <section className={`assistant-home assistant-${status}`}>
  <div className="assistant-welcome-line"><span className="assistant-kicker"><i/> YOUR PERSONAL DIGITAL ASSISTANT</span><button className="assistant-language-pill" onClick={onOpenLanguage} aria-label={`Response language ${selectedLanguage(responseLanguageLocked?responseLanguageCode:lang.code).name}. Change language`}><span className="language-script">{selectedLanguage(responseLanguageLocked?responseLanguageCode:lang.code).native}</span><span>{selectedLanguage(responseLanguageLocked?responseLanguageCode:lang.code).name}</span><ChevronRight size={15}/></button></div>
  <div className={`assistant-stage ${active?'session-active':''}`}>
   <div className={`assistant-orb-shell state-${status}`} role="img" aria-label={`JANASETU assistant is ${status}`}>
    <div className="orb-aura aura-one"/><div className="orb-aura aura-two"/><div className="orb-aura aura-three"/>
    <div className="assistant-orb"><div className="orb-glow"/><div className="orb-face"><span/><span/><i/></div><AudioLines className="orb-mark" size={26}/></div>
    <div className="orb-spark spark-one"/><div className="orb-spark spark-two"/>
   </div>
   <div className="assistant-status" role="status" aria-live="polite"><span className={`status-led led-${status}`}/>{COPY[status]}</div>
   <p className="assistant-prompt">{status==='idle'?'Tap Start Conversation and speak naturally.':status==='listening'?`Speak in a short sentence. Browser recognition is set to ${lang.name}; select another language before speaking it if the transcript is not recognized.`:status==='processing'?'Just a moment. Your words are being processed.':status==='speaking'?'I will listen again when I finish, or tap Interrupt & speak.':status==='error'?'Your conversation is safe. You can retry or type instead.':'Start a new conversation whenever you are ready.'}</p>
   {(transcript||latestUser||latestAssistant)&&<div className="assistant-turn-card">
    {latestUser&&<div className="turn-question"><span className="turn-label">YOU SAID{recognizedLabel?` · ${recognizedLabel.toUpperCase()}`:''}</span><p>{latestUser.text==='[Message hidden for your safety]'?'Message hidden for your safety':latestUser.text}</p></div>}
    {transcript&&!latestUser&&<div className="turn-question"><span className="turn-label">LIVE TRANSCRIPTION</span><p>{transcript}<i className="transcript-cursor"/></p></div>}
    {latestAssistant&&<div className="turn-answer"><span className="turn-label"><span className="answer-star">✦</span> JANASETU · {latestAssistant.source==='live'?'LIVE AI':latestAssistant.source==='simulation'?'SIMULATION ONLY':'DEMONSTRATION'}</span><p>{latestAssistant.text}</p>{latestAssistant.detected_intent==='bill'&&<button className="assistant-inline-action" onClick={openBill}>View fictional bill examples <ChevronRight size={15}/></button>}{phase==='speaking'&&<span className="speaking-caption"><AudioLines size={13}/> Speaking now</span>}</div>}
   </div>}
  </div>
  {error&&<div className="assistant-error" role="alert"><MicOff size={17}/><span>{error}</span><button onClick={()=>{setError('');startConversation()}}>Try again</button></div>}
  {voiceFallback&&<div className="assistant-voice-fallback" role="status"><VolumeX size={16}/>{voiceFallback}</div>}
  <div className="voice-control-row">
   {!active?<button className="assistant-start" onClick={startConversation}><span><Mic size={20}/></span><b>Start Conversation</b><small>Microphone starts only after you tap</small></button>:<>
    <button className="assistant-end" onClick={end}><Square size={16} fill="currentColor"/> End Conversation</button>
    {phase==='speaking'?<><button className="assistant-stop-speech" onClick={stopPlayback}><VolumeX size={16}/> Stop speaking</button><button className="assistant-interrupt" onClick={interrupt}><Mic size={17}/> Interrupt & speak</button></>:<button className="assistant-minor" onClick={stopPlayback} disabled={phase!=='listening'}><Pause size={16}/> Pause voice</button>}
   </>}
   {latestAssistant&&<button className="assistant-replay" aria-label="Replay last response" onClick={()=>speakAnswer(latestAssistant.text,latestAssistant.response_language_code||lang.code)}><RotateCcw size={16}/><span>Replay</span></button>}
  </div>
  <div className="assistant-helper-row"><span className="assistant-mic-indicator"><i className={active&&phase==='listening'?'mic-live':''}/>{active&&phase==='listening'?'Microphone on':'Microphone off'}</span><span className="helper-divider"/><span>{recognizedLabel||`${lang.native} · ${lang.name}`}</span><button className="assistant-text-toggle" onClick={()=>setShowText(value=>!value)}><Keyboard size={14}/>{showText?'Hide typing':'Type instead'}</button></div>
  {showText&&<form className="assistant-typing-fallback" onSubmit={submitTyped}><label htmlFor="assistant-text">Type a message in a language you prefer</label><div><input id="assistant-text" value={text} onChange={event=>setText(event.target.value)} placeholder="For example: explain my electricity bill"/><button disabled={!text.trim()||phase==='processing'}>Ask <ChevronRight size={16}/></button></div></form>}
  <div className="assistant-shortcuts-label"><span>QUICK HELP</span><i/></div>
  <div className="assistant-shortcuts"><button onClick={openBill}><span className="shortcut-icon shortcut-gold"><Zap size={18}/></span><span><b>Explain my bill</b><small>Understand an electricity bill</small></span><ChevronRight size={16}/></button><button onClick={()=>onNavigate?.('certificates')}><span className="shortcut-icon shortcut-blue"><FileCheck2 size={18}/></span><span><b>Get a certificate</b><small>See documents and next steps</small></span><ChevronRight size={16}/></button><button onClick={()=>onNavigate?.('chat')}><span className="shortcut-icon shortcut-lilac"><AudioLines size={18}/></span><span><b>Ask anything</b><small>Get a simple explanation</small></span><ChevronRight size={16}/></button></div>
  {activity.length>0&&<div className="assistant-recent"><span>RECENT TOPICS</span>{activity.slice(0,3).map((item,index)=><small key={`${item}-${index}`}>{item}</small>)}</div>}
  <div className="assistant-safety-line"><ShieldCheck size={15}/><span>JANASETU will never ask for your OTP or PIN.</span><span className="assistant-demo-label"><Check size={12}/>{navigator.onLine?'Private session':'Offline demo'}</span></div>
 </section>
}
