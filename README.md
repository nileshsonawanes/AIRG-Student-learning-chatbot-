# AIR G – School AI Learning Assistant

A student-friendly AI learning chatbot with class-aware explanations, subject selection, browser voice input/output, and SQLite chat history. Powered by the **Groq API** (fast, free-tier LLM inference).

## Features

- Class 1–10 selector with age-appropriate explanations
- Subject selector (Maths, Science, English, Social Science, Computer Science, AI, General)
- Student-focused AI tutor prompts with safety rules
- Quiz generation mode
- Voice input (browser SpeechRecognition) and read-aloud (SpeechSynthesis)
- Chat history saved in SQLite — create, reopen, and delete conversations
- Responsive layout for desktop and mobile

## Tech Stack

- **Backend:** Python, FastAPI, SQLite, httpx
- **AI:** Groq API (`openai/gpt-oss-120b` by default)
- **Frontend:** HTML, CSS, vanilla JavaScript

## Project Structure

```
AIRG-Learning-Assistant/
├── backend/
│   ├── main.py           # FastAPI app & API routes
│   ├── ai_engine.py      # Groq client & tutor system prompt
│   ├── database.py       # SQLite chat/message storage
│   └── requirements.txt
├── frontend/
│   ├── index.html
│   ├── script.js
│   └── style.css
├── .env.example          # Environment template (copy to .env)
└── README.md
```

## Setup

### 1. Prerequisites

- Python 3.10+
- A Groq API key — get one free at [console.groq.com](https://console.groq.com)

### 2. Install dependencies

```bash
cd backend
python -m venv venv
```

Activate the environment:

Windows:
```powershell
venv\Scripts\activate
```

macOS/Linux:
```bash
source venv/bin/activate
```

Install packages:
```bash
pip install -r requirements.txt
```

### 3. Configure API key

Copy [.env.example](cci:7://file:///d:/downloads/AIRG-Learning-Assistant%20%281%29/AIRG-Learning-Assistant/.env.example:0:0-0:0) to [.env](cci:7://file:///d:/downloads/AIRG-Learning-Assistant%20%281%29/AIRG-Learning-Assistant/backend/.env:0:0-0:0) in the **backend** folder (or project root) and add your key:

```bash
GROQ_API_KEY=gsk_your_key_here
GROQ_MODEL=openai/gpt-oss-120b
```

> Never commit [.env](cci:7://file:///d:/downloads/AIRG-Learning-Assistant%20%281%29/AIRG-Learning-Assistant/backend/.env:0:0-0:0) or expose the key in frontend code.

### 4. Run

From the [backend](cci:9://file:///d:/downloads/AIRG-Learning-Assistant%20%281%29/AIRG-Learning-Assistant/backend:0:0-0:0) folder:

```bash
uvicorn main:app --reload
```

Open **http://127.0.0.1:8000** — the app and API are served together.

The SQLite database (`backend/learning_assistant.db`) is created automatically.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check & model info |
| GET | `/api/chats` | List
