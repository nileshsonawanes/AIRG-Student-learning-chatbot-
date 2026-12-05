from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from pathlib import Path
import os

from database import init_db, list_chats, create_chat, get_chat, add_message, delete_chat
from ai_engine import generate_reply, GROQ_MODEL

app = FastAPI(title="AIR G Learning Assistant", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Restrict this to your frontend domain before public deployment.
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatCreate(BaseModel):
    grade: str = "5"
    subject: str = "General"

class ChatRequest(BaseModel):
    chat_id: int
    message: str = Field(min_length=1, max_length=5000)

@app.on_event("startup")
def startup():
    init_db()

@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "provider": "groq",
        "model": GROQ_MODEL
    }

@app.get("/api/chats")
def chats():
    return list_chats()

@app.post("/api/chats")
def new_chat(data: ChatCreate):
    chat_id = create_chat(data.grade, data.subject)
    return get_chat(chat_id)

@app.get("/api/chats/{chat_id}")
def chat_detail(chat_id: int):
    chat = get_chat(chat_id)
    if not chat:
        raise HTTPException(404, "Conversation not found")
    return chat

@app.delete("/api/chats/{chat_id}")
def remove_chat(chat_id: int):
    if not delete_chat(chat_id):
        raise HTTPException(404, "Conversation not found")
    return {"deleted": True}

@app.post("/api/chat")
async def chat(data: ChatRequest):
    chat = get_chat(data.chat_id)
    if not chat:
        raise HTTPException(404, "Conversation not found")

    user_message = data.message.strip()
    add_message(data.chat_id, "user", user_message)
    chat = get_chat(data.chat_id)

    history = [
        {"role": item["role"], "content": item["content"]}
        for item in chat["messages"]
    ]
    try:
        answer = await generate_reply(history, chat["grade"], chat["subject"])
    except Exception as exc:
        # Keep the user message in history, but do not expose secrets or stack traces.
        detail = str(exc)
        if "GROQ_API_KEY" in detail:
            raise HTTPException(503, detail)
        if "ConnectError" in type(exc).__name__ or "ConnectError" in detail:
            raise HTTPException(503, "Could not connect to the AI model. Check that Ollama is running and the model is downloaded.")
        raise HTTPException(502, f"AI request failed: {detail[:240]}")

    add_message(data.chat_id, "assistant", answer)
    return {"reply": answer, "chat": get_chat(data.chat_id)}

frontend = Path(__file__).resolve().parent.parent / "frontend"
app.mount("/", StaticFiles(directory=frontend, html=True), name="frontend")
