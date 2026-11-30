import os
import httpx
from .safety import SYSTEM_PROMPT

async def generate(message: str, language: str, history: list[dict]) -> str | None:
    provider = os.getenv("AI_PROVIDER", "gemini").lower()
    timeout = httpx.Timeout(12.0, connect=4.0)
    if provider == "openai" and os.getenv("OPENAI_API_KEY"):
        payload = {"model": os.getenv("OPENAI_MODEL", "gpt-4o-mini"), "messages": [{"role":"system","content":f"{SYSTEM_PROMPT}\nSelected language: {language}"}, *history[-8:], {"role":"user","content":message}], "max_tokens":350, "temperature":0.3}
        async with httpx.AsyncClient(timeout=timeout) as client:
            r = await client.post("https://api.openai.com/v1/chat/completions", headers={"Authorization":f"Bearer {os.environ['OPENAI_API_KEY']}"}, json=payload)
            r.raise_for_status(); return r.json()["choices"][0]["message"]["content"].strip()
    if provider == "gemini" and os.getenv("GEMINI_API_KEY"):
        model = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
        contents = []
        for turn in history[-8:]:
            role = "model" if turn.get("role") == "assistant" else "user"
            contents.append({"role":role,"parts":[{"text":str(turn.get("content", ""))[:2000]}]})
        contents.append({"role":"user","parts":[{"text":message}]})
        payload = {"system_instruction":{"parts":[{"text":f"{SYSTEM_PROMPT}\nSelected language: {language}"}]},"contents":contents,"generationConfig":{"maxOutputTokens":350,"temperature":0.3}}
        async with httpx.AsyncClient(timeout=timeout) as client:
            r=await client.post(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",params={"key":os.environ["GEMINI_API_KEY"]},json=payload)
            r.raise_for_status();return r.json()["candidates"][0]["content"]["parts"][0]["text"].strip()
    return None
