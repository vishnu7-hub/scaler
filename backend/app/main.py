import os
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from app.routes.chat import router as chat_router
from app.services.ai_provider import generate
from app.services.safety import contains_sensitive

load_dotenv(Path(__file__).resolve().parents[1]/".env")
app=FastAPI(title="JANASETU API",version="1.0.0",docs_url="/api/docs")
origins=[x.strip() for x in os.getenv("ALLOWED_ORIGINS","http://localhost:5173,http://127.0.0.1:5173").split(",") if x.strip()]
app.add_middleware(CORSMiddleware,allow_origins=origins,allow_credentials=False,allow_methods=["GET","POST"],allow_headers=["Content-Type"])
app.include_router(chat_router,prefix="/api")
@app.get("/api/health")
async def health():
    provider=os.getenv("AI_PROVIDER","gemini").lower();configured=bool(os.getenv("GEMINI_API_KEY")) if provider=="gemini" else bool(os.getenv("OPENAI_API_KEY")) if provider=="openai" else False
    return {"status":"ok","ai_provider":provider,"ai_available":configured,"demo_mode":not configured}
class TranslateRequest(BaseModel):
    text:str=Field(min_length=1,max_length=2000)
    target_language:str=Field(min_length=2,max_length=20)
@app.post("/api/translate")
async def translate(body:TranslateRequest):
    if contains_sensitive(body.text):
        return {"translated_text":None,"source_type":"safety","message":"This text may contain sensitive information. It was not sent for translation."}
    try:
        translated=await generate(f"Translate this text into language {body.target_language}. Preserve meaning and appropriate script. Return only the translation. Text: {body.text}",body.target_language,[])
    except Exception:
        translated=None
    if translated:
        return {"translated_text":translated,"source_type":"live","message":"Translated with the configured AI provider. Please check important details."}
    return {"translated_text":None,"source_type":"unavailable","message":"Translation is not configured. Please use the original text or a trusted translation service."}
class BillRequest(BaseModel):
    filename:str=Field(max_length=160)
    content_type:str=Field(pattern="^image/(jpeg|png|webp)$")
    size_bytes:int=Field(gt=0,le=8*1024*1024)
@app.post("/api/analyze-bill")
async def analyze_bill(body:BillRequest):
    return {"status":"manual_review_required","fields":{},"message":"Image text extraction is not configured. Enter or correct bill details manually; no information was inferred."}

# Safe task-planning endpoints. This release deliberately simulates actions;
# real Windows/Android execution requires a separately installed trusted agent.
from app.services.action_engine import plan_action, execute_simulated, ActionValidationError
class ActionPlanRequest(BaseModel):
    action: str = Field(min_length=2, max_length=60)
    parameters: dict = Field(default_factory=dict)
class ActionExecuteRequest(BaseModel):
    plan: dict
    approved: bool = False
@app.get('/api/actions')
async def list_actions():
    from app.services.action_engine import ACTIONS
    return {"execution_mode":"simulation", "actions":[{"name":x.name,"description":x.description,"requires_approval":x.requires_approval,"parameters":list(x.parameters)} for x in ACTIONS.values()]}
@app.post('/api/actions/plan')
async def create_action_plan(body: ActionPlanRequest):
    try:
        return plan_action(body.action, body.parameters)
    except ActionValidationError as exc:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail=str(exc))
@app.post('/api/actions/execute')
async def execute_action(body: ActionExecuteRequest):
    try:
        return execute_simulated(body.plan, body.approved)
    except ActionValidationError as exc:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail=str(exc))
