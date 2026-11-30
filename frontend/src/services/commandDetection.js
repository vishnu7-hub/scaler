import{languages}from'../config/languages.js';

export function detectLanguageSwitch(value){
  const text=String(value||'').normalize('NFKC').toLocaleLowerCase().replace(/\s+/g,' ').trim();
  const directed=/\b(?:change|switch|set|speak|talk|respond|reply|answer|use)\b/.test(text)||/\bfrom\b.+\bto\b/.test(text);
  if(!directed)return null;
  const aliases=languages.flatMap(language=>[language.name,language.voiceName,language.native].filter(Boolean).map(alias=>({code:language.code,name:language.name,alias:String(alias).normalize('NFKC').toLocaleLowerCase()}))).sort((a,b)=>b.alias.length-a.alias.length);
  for(const item of aliases){
    const escaped=item.alias.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s+');
    if(new RegExp(`(?:^|[^\\p{L}])${escaped}(?:$|[^\\p{L}])`,'u').test(text))return {code:item.code,name:item.name};
  }
  return null;
}

export function detectVoiceCommand(value) {
  const text=String(value||'').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim();
  if(/\b(end|stop|finish) (the )?(conversation|session|listening)\b/.test(text))return 'end';
  if(/\b(stop|quiet|pause) (speaking|talking|voice)\b/.test(text))return 'stop-speaking';
  if(/\b(repeat|say) (that|it|again|last answer)\b/.test(text))return 'repeat';
  if(/\b(speak|talk) (more )?slowly\b/.test(text))return 'slow';
  if(/\b(go|take me) (back )?home\b/.test(text))return 'home';
  if(/\b(?:explain|show|open|try|use|upload) (?:my |a |the )?(?:(?:sample|fictional) )?(?:electricity )?bill(?:s)?\b/.test(text))return 'bill';
  if(/\b(income|caste|residence) certificate\b/.test(text))return 'certificate';
  if(/\b(change|switch) (?:your |the )?language\b/.test(text))return 'language';
  if(/^(?:open|show) help$|^help$/.test(text))return 'help';
  return null;
}
