import re
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from app.services.safety import contains_sensitive, SENSITIVE_REPLY
from app.services.ai_provider import generate

router=APIRouter()
class Turn(BaseModel):
    role:str=Field(pattern="^(user|assistant)$")
    content:str=Field(max_length=2000)
class ChatRequest(BaseModel):
    message:str=Field(min_length=1,max_length=4000)
    selected_language:str=Field(default="en",min_length=2,max_length=35)
    detected_language:str|None=Field(default=None,max_length=80)
    language_code:str|None=Field(default=None,max_length=35)
    preferred_response_language:str|None=Field(default=None,max_length=35)
    conversation_history:list[Turn]=Field(default_factory=list,max_length=12)
    intent_context:str|None=Field(default=None,max_length=80)
class ChatResponse(BaseModel):
    answer:str
    detected_intent:str
    language:str
    language_code:str
    response_language:str
    response_language_code:str
    suggested_actions:list[str]
    source_type:str
    requires_clarification:bool

LANGUAGE_NAMES={"en":"English","as":"Assamese","bn":"Bengali","brx":"Bodo","doi":"Dogri","gu":"Gujarati","hi":"Hindi","kn":"Kannada","ks":"Kashmiri","kok":"Konkani","mai":"Maithili","ml":"Malayalam","mni":"Manipuri","mr":"Marathi","ne":"Nepali","or":"Odia","pa":"Punjabi","sa":"Sanskrit","sat":"Santali","sd":"Sindhi","ta":"Tamil","te":"Telugu","ur":"Urdu"}
LANGUAGE_TAGS={"en":"en-IN","as":"as-IN","bn":"bn-IN","brx":"brx-IN","doi":"doi-IN","gu":"gu-IN","hi":"hi-IN","kn":"kn-IN","ks":"ks-IN","kok":"kok-IN","mai":"mai-IN","ml":"ml-IN","mni":"mni-IN","mr":"mr-IN","ne":"ne-NP","or":"or-IN","pa":"pa-IN","sa":"sa-IN","sat":"sat-IN","sd":"sd-IN","ta":"ta-IN","te":"te-IN","ur":"ur-IN"}

def _repair_legacy_text(value:str)->str:
    try:return value.encode("cp1252").decode("utf-8")
    except (UnicodeEncodeError,UnicodeDecodeError):return value

def _bill_task_reply(message:str,history:list[Turn],language_code:str):
    """Small deterministic, explicitly simulated bill task for the prototype."""
    if language_code != "en":
        return None
    lower=message.lower().strip()
    context=" ".join(turn.content.lower() for turn in history[-6:])
    bill_context=any(term in context for term in ("electricity bill","home connection","sample bill","1840"))
    if re.search(r"\b(check|show|what is|find).{0,30}(my )?(electricity )?bill\b|\belectricity bill\b",lower):
        return ("bill_task","Which electricity connection would you like me to check? I can use a fictional home sample for this demonstration.",True)
    if re.search(r"\b(home|home connection|my home)\b",lower) and bill_context:
        return ("bill_task","The fictional home sample shows ₹1,840 due on December 8, 2026. This is example data, not a real bill. Would you like me to prepare a simulated payment preview?",False)
    if re.search(r"\b(pay|prepare payment)\b",lower) and bill_context:
        return ("bill_payment_preview","I can prepare a simulation preview for ₹1,840. No payment will be made. Please say “confirm simulation” to continue, or “cancel”.",False)
    if re.search(r"\bconfirm simulation\b",lower) and bill_context and "simulation preview" in context:
        return ("bill_payment_simulation","Simulation complete: the confirmation step was recorded, but no payment was made and no transaction was verified.",False)
    if re.search(r"\bcancel\b",lower) and bill_context:
        return ("bill_task","Cancelled. No payment was made.",False)
    return None

def _service_task_reply(message:str,history:list[Turn],language_code:str):
    """Conversational, deterministic service previews; all outcomes remain fictional."""
    if language_code != "en": return None
    lower=message.lower().strip()
    context=" ".join(turn.content.lower() for turn in history[-8:])
    confirmed=bool(re.search(r"\bconfirm simulation\b",lower))
    if confirmed:
        if "appointment preview ready" in context and "doctor" in context:
            return ("doctor_appointment_simulation","Appointment simulation recorded. No clinic was contacted and no appointment was booked.",False)
        if "preview ready for the fictional train option" in context and "book this" in context:
            return ("train_booking_simulation","Train booking simulation recorded. No ticket was booked and no fare was charged.",False)
        if "prepare a simulation to open" in context:
            return ("desktop_operation_simulation","Desktop action simulation recorded. No application was opened.",False)
    if re.search(r"\b(book appointment|book it)\b",lower) and "fictional result:" in context and "doctor" in context:
        return ("doctor_appointment_preview","Appointment preview ready using the fictional slot. Please say “confirm simulation” to record the demo, or “cancel”. No clinic will be contacted.",False)
    if re.search(r"\b(train|railway|rail ticket|train ticket)\b",lower) or "train" in context:
        if confirmed and "preview ready for the fictional train option" in context and "book this" in context:
            return ("train_booking_simulation","Train booking simulation recorded. No ticket was booked and no fare was charged.",False)
        route=re.search(r"\bfrom\s+([a-z][a-z .'-]{1,35}?)\s+to\s+([a-z][a-z .'-]{1,35}?)(?:\s+on\s+(.{3,30}))?$",lower)
        if not route:
            if "fictional search:" in context and "book this" in context:
                return ("train_booking_preview","I can prepare the fictional option shown earlier. Please say “confirm simulation” to record the demo, or “cancel”. No ticket will be booked.",False)
            return ("train_search","Which two stations and travel date should I use? I’ll show fictional search results for this prototype.",True)
        origin,destination,travel_date=(route.group(1).strip(),route.group(2).strip(),(route.group(3) or "your selected date").strip())
        return ("train_search",f"Fictional search: {origin.title()} to {destination.title()} on {travel_date}. Demo option: Janasetu Express, 9:00 AM, sleeper, ₹500 (example fare). Say “book this” to prepare a simulation preview. No live availability was checked.",False)
    if re.search(r"\b(book this|book option|reserve this)\b",lower) and any(x in context for x in ("fictional search:","train")):
        if confirmed and "preview ready for the fictional train option" in context and "book this" in context:
            return ("train_booking_simulation","Train booking simulation recorded. No ticket was booked and no fare was charged.",False)
        return ("train_booking_preview","Preview ready for the fictional train option. Please say “confirm simulation” to record the demo, or “cancel”. No ticket will be booked.",False)
    if re.search(r"\b(doctor|appointment|clinic|physician)\b",lower) or "doctor" in context or "speciality" in context or "specialty" in context:
        if confirmed and "appointment preview ready" in context:
            return ("doctor_appointment_simulation","Appointment simulation recorded. No clinic was contacted and no appointment was booked.",False)
        details=re.search(r"\b(?:for|need|see)\s+(?:a\s+)?([a-z -]{3,35}?)\s+(?:doctor|appointment)\s+(?:in|near)\s+([a-z -]{2,35})\b",lower) or re.search(r"\b(cardiology|dermatology|dentist|dermatologist|pediatrics|orthopedics|ophthalmology|general physician)\s+(?:in|near)\s+([a-z -]{2,35})\b",lower)
        if details:
            specialty,location=details.group(1).strip(),details.group(2).strip()
            return ("doctor_search",f"Fictional result: {specialty.title()} doctor near {location.title()}, with a sample slot tomorrow at 10:00 AM. This is not live clinic availability. Say “book appointment” to prepare a simulation preview.",False)
        if "fictional result:" in context and re.search(r"\b(book appointment|book it)\b",lower):
            return ("doctor_appointment_preview","Appointment preview ready using the fictional slot. Please say “confirm simulation” to record the demo, or “cancel”. No clinic will be contacted.",False)
        if "appointment preview ready" in context:
            return ("doctor_appointment_preview","I can prepare the fictional slot shown earlier. Please say “confirm simulation” to record the demo, or “cancel”. No appointment will be booked.",False)
        return ("doctor_search","What medical speciality and city should I use? I can show a fictional appointment example, not live clinic availability.",True)
    app_match=re.search(r"\b(?:open|launch|start)\s+(notepad|calculator|chrome|edge|firefox|vscode|vs code)\b",lower)
    if app_match:
        app_name=app_match.group(1).replace("vs code","vscode")
        if confirmed and "prepare a simulation to open" in context:
            return ("desktop_operation_simulation","Desktop action simulation recorded. No application was opened.",False)
        return ("desktop_operation_preview",f"I can prepare a simulation to open {app_name}. No application will open. Say “confirm simulation” to record the demo, or “cancel”.",False)
    if re.fullmatch(r"cancel|no|never mind",lower) and any(tag in context for tag in ("_preview","fictional search:","doctor_search")):
        return ("task_cancelled","Cancelled. No booking, payment, or device action occurred.",False)
    return None

def demo(message:str,language_code:str,history:list[Turn]):
    lower=message.lower()
    context=" ".join(turn.content.lower() for turn in history[-8:])
    if re.fullmatch(r"(?:hi|hello|hey|good morning|good afternoon|good evening)(?:[, ]+how are you)?[.!?, ]*",lower.strip()):answer,intent,actions,clarify="Hello! I'm JANASETU. How can I help you today?","greeting",[],False
    elif "\u0c0e\u0c32\u0c3e" in lower and "\u0c09\u0c28\u0c4d\u0c28\u0c3e\u0c30\u0c41" in lower:answer,intent,actions,clarify="\u0c28\u0c47\u0c28\u0c41 \u0c2c\u0c3e\u0c17\u0c41\u0c28\u0c4d\u0c28\u0c3e\u0c28\u0c41, \u0c27\u0c28\u0c4d\u0c2f\u0c35\u0c3e\u0c26\u0c3e\u0c32\u0c41! \u0c28\u0c47\u0c28\u0c41 JANASETU. \u0c2e\u0c40 \u0c35\u0c3f\u0c26\u0c4d\u0c2f\u0c41\u0c24\u0c4d \u0c2c\u0c3f\u0c32\u0c4d\u0c32\u0c41, \u0c38\u0c02\u0c26\u0c47\u0c36\u0c3e\u0c32\u0c41 \u0c32\u0c47\u0c26\u0c3e \u0c38\u0c30\u0c4d\u0c1f\u0c3f\u0c2b\u0c3f\u0c15\u0c46\u0c1f\u0c4d \u0c2e\u0c3e\u0c30\u0c4d\u0c17\u0c26\u0c30\u0c4d\u0c36\u0c15\u0c24\u0c4d\u0c35\u0c02\u0c32\u0c4b \u0c38\u0c39\u0c3e\u0c2f\u0c02 \u0c1a\u0c47\u0c2f\u0c17\u0c32\u0c28\u0c41.","greeting",[],False
    elif re.search(r"\bwhat can you do\b|\bwhat can you help me with\b|\bhow can you help me\b",lower):answer,intent,actions,clarify="I'm JANASETU. I can explain bills, help you understand messages, and give general certificate guidance. I cannot make payments or submit applications.","capabilities",[],False
    elif any(x in lower for x in ["otp","pin","cvv","password"]):answer,intent,actions,clarify=SENSITIVE_REPLY,"safety",[],False
    elif any(x in lower for x in ["bill","electricity","current"]):answer,intent,actions,clarify="I can help you understand your electricity bill. Choose a fictional sample bill or upload an image and review its details.","bill",["Try a sample bill","Upload a bill"],False
    elif any(x in lower for x in ["certificate","income","caste","residence"]):answer,intent,actions,clarify="I can guide you through general preparation steps. Requirements vary by state, so please verify them with the official portal or a service centre. Which state are you applying in?","certificate",["View certificate guides"],True
    elif any(x in lower for x in ["last date","due date","when is","deadline"]) and any(x in context for x in ["bill","electricity"]):answer,intent,actions,clarify="The fictional sample bill is due on 15 December 2026. Please check your own bill for its actual due date.","bill_follow_up",[],False
    elif any(x in lower for x in ["late","higher","unit","pay it","pay this bill"]) and any(x in context for x in ["bill","electricity","sample"]):answer,intent,actions,clarify="Late payment charges may depend on your electricity provider. Check your bill or the provider's official website.","bill_follow_up",[],False
    else:answer,intent,actions,clarify="I can help you take the next step. Could you tell me a little more about what you need?","general",[],True
    if language_code=="te":
        if intent=="bill":answer="మీ విద్యుత్ బిల్లును అర్థం చేసుకోవడంలో నేను సహాయం చేస్తాను. నమూనా బిల్లును ఎంచుకోండి లేదా బిల్లు చిత్రాన్ని అప్‌లోడ్ చేయండి."
        elif intent=="bill_follow_up":answer="ఆలస్యంగా చెల్లిస్తే అదనపు ఛార్జీలు ఉండవచ్చు. మీ విద్యుత్ సంస్థ అధికారిక బిల్లు లేదా వెబ్‌సైట్‌లో వివరాలను తనిఖీ చేయండి."
        elif intent=="safety":answer="దయచేసి OTP, PIN లేదా పాస్‌వర్డ్‌ను ఎవరితోనూ పంచుకోవద్దు. JANASETU వాటిని అడగదు. సందేహం ఉంటే మీ బ్యాంకును అధికారిక మార్గంలో సంప్రదించండి."
    if language_code=="hi":
        if intent=="bill":answer="मैं आपके बिजली के बिल को समझने में मदद कर सकता हूँ। एक काल्पनिक नमूना बिल चुनें या बिल की तस्वीर अपलोड करें।"
        elif intent=="bill_follow_up":answer="देर से भुगतान करने पर अतिरिक्त शुल्क लग सकता है। अपने बिजली प्रदाता के आधिकारिक बिल या वेबसाइट पर जानकारी जाँचें।"
        elif intent=="safety":answer="कृपया अपना OTP, PIN या पासवर्ड किसी के साथ साझा न करें। JANASETU आपसे यह जानकारी नहीं माँगेगा। संदेह होने पर अपने बैंक से आधिकारिक माध्यम से संपर्क करें।"
    return _repair_legacy_text(answer),intent,actions,clarify

@router.post("/chat",response_model=ChatResponse)
async def chat(body:ChatRequest):
    message=body.message.strip()
    if not message:raise HTTPException(422,"Please enter a message.")
    code=body.language_code or body.selected_language
    response_code=body.preferred_response_language or code
    if contains_sensitive(message):
        return ChatResponse(answer=SENSITIVE_REPLY,detected_intent="safety",language=code,language_code=LANGUAGE_TAGS.get(code,code),response_language=LANGUAGE_NAMES.get(response_code,response_code),response_language_code=LANGUAGE_TAGS.get(response_code,response_code),suggested_actions=[],source_type="safety",requires_clarification=False)
    history=[x.model_dump() for x in body.conversation_history]
    task_reply=_bill_task_reply(message,body.conversation_history,response_code)
    task_reply=task_reply or _service_task_reply(message,body.conversation_history,response_code)
    if task_reply:
        intent,answer,clarify=task_reply
        return ChatResponse(answer=answer,detected_intent=intent,language=code,language_code=LANGUAGE_TAGS.get(code,code),response_language=LANGUAGE_NAMES.get(response_code,response_code),response_language_code=LANGUAGE_TAGS.get(response_code,response_code),suggested_actions=["Cancel"] if intent.endswith("preview") else [],source_type="simulation",requires_clarification=clarify)
    known_answer,known_intent,known_actions,known_clarification=demo(message,response_code,body.conversation_history)
    if known_intent in {"greeting","capabilities"}:
        localized=response_code=="en" or (response_code=="te" and known_intent=="greeting")
        answer=known_answer if localized else f"I can show this demonstration in English for now. {known_answer}"
        answer=_repair_legacy_text(answer)
        actual_code=response_code if localized else "en"
        return ChatResponse(answer=answer,detected_intent=known_intent,language=code,language_code=LANGUAGE_TAGS.get(code,code),response_language=LANGUAGE_NAMES.get(actual_code,actual_code),response_language_code=LANGUAGE_TAGS.get(actual_code,actual_code),suggested_actions=[],source_type="demonstration",requires_clarification=False)
    provider_language=LANGUAGE_NAMES.get(response_code,response_code)
    try:answer=await generate(message,provider_language,history)
    except Exception:
        answer=None
    if answer:return ChatResponse(answer=answer,detected_intent=body.intent_context or "general",language=code,language_code=LANGUAGE_TAGS.get(code,code),response_language=LANGUAGE_NAMES.get(response_code,response_code),response_language_code=LANGUAGE_TAGS.get(response_code,response_code),suggested_actions=[],source_type="live",requires_clarification=False)
    text,intent,actions,clarify=demo(message,response_code,body.conversation_history)
    demo_translations={"te":{"bill","bill_follow_up","safety","greeting"},"hi":{"bill","bill_follow_up","safety"}}
    actual_response_code=response_code if response_code=="en" or intent in demo_translations.get(response_code,set()) else "en"
    if actual_response_code!=response_code:text=f"I can show this demonstration in English for now. {text}"
    return ChatResponse(answer=text,detected_intent=intent,language=code,language_code=LANGUAGE_TAGS.get(code,code),response_language=LANGUAGE_NAMES.get(actual_response_code,actual_response_code),response_language_code=LANGUAGE_TAGS.get(actual_response_code,actual_response_code),suggested_actions=actions,source_type="demonstration",requires_clarification=clarify)
