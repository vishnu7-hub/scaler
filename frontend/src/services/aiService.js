import{selectedLanguage}from'../config/languages.js';
const base=import.meta.env?.VITE_API_BASE_URL||'http://127.0.0.1:8000';

export async function askAssistant(message, language, history=[], detectedCode=language.code, preferredResponseLanguage=detectedCode) {
 try {
  const response=await fetch(`${base}/api/chat`,{
   method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({message,detected_language:language.name,language_code:detectedCode,preferred_response_language:preferredResponseLanguage,selected_language:detectedCode,conversation_history:history}),
   signal:AbortSignal.timeout(12000)
  });
  if(!response.ok)throw new Error('Assistant service returned an error.');
  return await response.json();
 } catch { return demoAnswer(message,selectedLanguage(preferredResponseLanguage),history) }
}

export async function executeSimulatedAction(plan, approved=false) {
 const response=await fetch(`${base}/api/actions/execute`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({plan,approved}),signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw new Error('Could not record the simulation step.');
 return response.json();
}

export async function planSimulatedAction(action, parameters) {
 const response=await fetch(`${base}/api/actions/plan`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,parameters}),signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw new Error('Could not prepare the simulation.');
 return response.json();
}

export function demoAnswer(message,language,history=[]) {
 const lower=message.toLowerCase();const prior=history.map(turn=>turn.content||'').join(' ').toLowerCase();
 let answer='I can help you take the next step. Could you tell me a little more about what you need?';let intent='general';
 if(/\u0c0e\u0c32\u0c3e/.test(lower)&&/\u0c09\u0c28\u0c4d\u0c28\u0c3e\u0c30\u0c41/.test(lower)){intent='greeting';answer='నేను బాగున్నాను, ధన్యవాదాలు! నేను JANASETU. మీ విద్యుత్ బిల్లు, సందేశాలు లేదా సర్టిఫికెట్ మార్గదర్శకత్వంలో సహాయం చేయగలను.'}
 else if(/^(?:hi|hello|hey|good morning|good afternoon|good evening)(?:[, ]+how are you)?[.!?,\s]*$/.test(lower.trim())){intent='greeting';answer="Hello! I'm JANASETU. How can I help you today?"}
 else if(/\bwhat can you do\b|\bwhat can you help me with\b|\bhow can you help me\b/.test(lower)){intent='capabilities';answer="I'm JANASETU. I can explain bills, help you understand messages, and give general certificate guidance. I cannot make payments or submit applications."}
 else if(/otp|pin|cvv|password|bank message/.test(lower)){intent='safety';answer="Please do not share your OTP or PIN with anyone. JANASETU will never ask for it. Contact your bank using its official customer-care channel if you are unsure."}
 else if(/bill|electricity|current/.test(lower)){intent='bill';answer="I can help explain your electricity bill. Choose a fictional sample bill or upload a bill image to review its details."}
 else if(/certificate|income|caste|residence/.test(lower)){intent='certificate';answer="I can guide you through the general steps. Requirements differ by state, so please verify the current details with your official state portal or a service centre. Which state are you applying in?"}
 else if(/last date|due date|when is|deadline/.test(lower)&&/bill|electricity|₹1,240|15 december/.test(prior)){intent='bill_follow_up';answer='The fictional sample bill is due on 15 December 2026. Please check your own bill for its actual due date.'}
 else if(/late|higher|units|pay this bill|pay it/.test(lower)&&/bill|electricity|₹1,240|sample/.test(prior)){intent='bill_follow_up';answer=/late/.test(lower)?'Late payment charges may apply depending on your electricity provider. Please check your bill or the provider’s official website.':/unit/.test(lower)?'A unit measures electricity used during the billing period. Compare the current and previous meter readings printed on your bill.':'Use the payment methods listed on your electricity provider’s official website or bill. Never share an OTP or PIN.'}
 if(language.code==='te'&&intent==='bill')answer='మీ విద్యుత్ బిల్లును అర్థం చేసుకోవడంలో నేను సహాయం చేస్తాను. నమూనా బిల్లును ఎంచుకోండి లేదా బిల్లు చిత్రాన్ని అప్‌లోడ్ చేయండి.';
 if(language.code==='te'&&intent==='bill_follow_up'&&/late/.test(lower))answer='ఆలస్యంగా చెల్లిస్తే అదనపు ఛార్జీలు ఉండవచ్చు. మీ విద్యుత్ సంస్థ అధికారిక బిల్లు లేదా వెబ్‌సైట్‌లో వివరాలను తనిఖీ చేయండి.';
 if(language.code==='hi'&&intent==='bill')answer='मैं आपके बिजली के बिल को समझने में मदद कर सकता हूँ। एक काल्पनिक नमूना बिल चुनें या बिल की तस्वीर अपलोड करें।';
 if(language.code==='hi'&&intent==='safety')answer='कृपया अपना OTP, PIN या पासवर्ड किसी के साथ साझा न करें। JANASETU आपसे यह जानकारी नहीं माँगेगा। संदेह होने पर अपने बैंक से आधिकारिक माध्यम से संपर्क करें।';
 const localized={te:['bill','bill_follow_up','safety','greeting'],hi:['bill','bill_follow_up','safety']};
 const responseLanguage=language.code==='en'||localized[language.code]?.includes(intent)?language:selectedLanguage('en');
 if(responseLanguage.code!==language.code)answer=`I can show this demonstration in English for now. ${answer}`;
 return {answer,detected_intent:intent,language:language.code,language_code:language.bcp47,response_language:responseLanguage.name,response_language_code:responseLanguage.bcp47,suggested_actions:intent==='bill'?['Try a sample bill','Upload a bill']:[],source_type:'demonstration',requires_clarification:intent==='certificate'};
}
