# JANASETU

**Your Voice. Your Language. Your Digital Access.**

JANASETU is a voice-first multilingual AI assistant prototype designed to help people understand everyday digital services and progressively move toward personal task execution across Windows and Android. The current release combines conversational guidance, speech interaction, safety controls, and a simulation-only action-planning API. Real operating-system execution is a planned integration and is not claimed by this release.

## What it does

- Offers 23 language choices, text-first access, and browser-detected speech input/output support.
- Provides an assistant conversation with a clearly labelled demonstration mode and optional Gemini or OpenAI integration.
- Explains fictional electricity bill samples and supports image upload with manual review (OCR is not configured).
- Gives indicative certificate preparation guidance and one-step-at-a-time instructions.
- Offers temporary form preparation with explicit consent. It never submits to a government portal.
- Detects common sensitive credential disclosures and warns users without echoing their message.
- Includes accessibility settings, offline shell support, and installable PWA metadata.

This is not an official government service. Government requirements, fees, eligibility, and deadlines must be checked with the relevant official source.

## Current release scope

Implemented in this repository:
- React + Vite assistant interface with typing and browser speech support where available.
- FastAPI conversation API with optional Gemini/OpenAI integration and clearly labelled demonstration fallback.
- Conversation-context support for supported follow-up guidance.
- Safety checks for sensitive credentials.
- Bill and certificate guidance workflows, including explicit limitations on OCR and external submissions.
- Action catalog, action planner, validation, approval states, and simulation endpoint.

The action API is **simulation-only**. It does not launch applications, read files, take screenshots, change settings, send messages, or control Android. A trusted, separately installed Windows/Android agent, device authentication, permission UX, and real execution verification are required before those capabilities can be enabled. Wake-word listening is also not implemented in the browser prototype.

## Action planning API

- `GET /api/actions` lists supported action types and confirms `execution_mode: simulation`.
- `POST /api/actions/plan` validates an action and its parameters. Example body: `{"action":"open_application","parameters":{"application":"notepad"}}`.
- `POST /api/actions/execute` accepts a plan and an `approved` boolean. It returns `simulated_success` only to indicate validation completed; `result.performed` remains `false`.

Supported planning types: `open_application` (allow-list: Chrome, Edge, Firefox, VS Code, Notepad, Calculator), `open_website` (HTTP/HTTPS only), `create_folder`, `find_file`, `take_screenshot`, and `delete_file`. Folder creation, screenshots, and deletion require approval in the planner. No shell commands are accepted or executed.

## Architecture

```text
frontend/  React + Vite SPA, PWA shell, in-memory workflow state
backend/   FastAPI REST API, provider-independent chat interface
```

The browser stores only the selected language preference in localStorage. Accessibility settings last for the current page session. Form details and conversation history stay in memory. The service worker caches the application shell only; it does not cache API responses.

## Run locally

Requirements: Node.js 18+ and Python 3.10+.

### Run with Docker

Requirements: Docker Desktop (or Docker Engine) with the Compose plugin.

From the repository root, run:

```sh
docker compose up --build
```

Open `http://localhost:5173`. The frontend proxies API requests to the backend container. The API is also available at `http://localhost:8000/api/docs`. To stop the app, press `Ctrl+C`; run `docker compose down` to remove the containers. The app uses demonstration mode by default. To enable an AI provider, set `AI_PROVIDER` and its API key in the shell or a root `.env` file before starting Compose.

### Frontend

```sh
cd frontend
npm install
copy .env.example .env
npm run dev
```

Vite serves at `http://localhost:5173` by default.

### Backend

```sh
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```

Health check: `GET http://localhost:8000/api/health`. API documentation: `http://localhost:8000/api/docs`.

## AI configuration

By default, the app works without a key and labels responses as **Demonstration response**. To enable a provider, edit `backend/.env`:

```env
AI_PROVIDER=gemini
GEMINI_API_KEY=your_key_here
OPENAI_API_KEY=
DEMO_MODE=false
ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Set `AI_PROVIDER=openai` and configure `OPENAI_API_KEY` to use OpenAI. Optional model overrides are `GEMINI_MODEL` and `OPENAI_MODEL`. Keys are read only by the backend. The server uses short provider timeouts and returns safe demo guidance if a provider fails. Keep `.env` out of source control.

## Voice support

Start the microphone intentionally with **Start Conversation**. The browser recognizer uses the current language's BCP-47 locale, submits only final speech results, and restarts between turns. JANASETU detects each returned transcript from its script, with lexical hints for common English/Hindi phrases. It can identify many script changes (for example Telugu to English); language detection is ambiguous for languages sharing a script and for transliteration. When confidence is low it asks the user to retry or select a language.

Web Speech recognition listens in the selected locale for each turn; it cannot reliably identify a different language before it transcribes. Script-based detection can switch the next turn only when the browser returns a transcript in that script. No cloud audio transcription provider is configured, so if you are changing spoken language, select it first in the language picker; typing remains available when the browser does not transcribe it. The app never claims that listing a language guarantees voice recognition. Automatic playback requires an installed voice matching the response language; JANASETU does not silently use an unrelated voice. It pauses recognition during spoken playback, resumes after the reply, and supports button-based interruption and ending the session. The microphone is never started on page load.

With no AI key, the backend demo has English responses, plus selected Telugu and Hindi bill/safety examples. For other unsupported demo text, it explicitly reports an English response locale. With Gemini or OpenAI configured, the backend asks the provider to answer in the latest detected or requested language. The UI labels are not fully translated into all 23 languages.

## Add a language

Edit `frontend/src/config/languages.js`. Add a BCP-47 code, English and native names, and the text direction (`ltr` or `rtl`). Add or adjust any speech locale mapping in `voiceCapabilities`. Never mark browser voice as available based on the catalog alone.

## Run/build checks

```sh
cd frontend
npm test
npm run build
```

```sh
cd backend
python -m unittest discover -s tests -v
python -m compileall app
```

Manual demo path: select Telugu (if desired), ask about a bill, choose a fictional sample, ask a bill follow-up, open Income Certificate, accept the consent prompt, and advance the guide. In conversation, mention an OTP to show the safety reminder. Sample bill records are fictional.

## Deployment

- **Vercel:** set the project root to `frontend`, build command `npm run build`, output `dist`, and set `VITE_API_BASE_URL` to the deployed backend URL. Configure the backend CORS allowlist to include the deployed frontend origin.
- **Render:** create a Python web service with root `backend`, build command `pip install -r requirements.txt`, start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Set provider keys and `ALLOWED_ORIGINS` as service environment variables.
- **GitHub:** commit the source and `.env.example` files only. Add no API secrets to the repository.

The Vite development server is not a production host. Use HTTPS for deployed microphone access and service worker installation.

## Limitations and safety

- Speech APIs vary across browsers; voice availability is never guaranteed by language selection.
- The included translation endpoint responds that translation is not configured. It does not fabricate translations.
- Bill images are validated and then reviewed manually. No OCR provider is configured.
- Certificate details are indicative preparation examples, not verified official rules or links.
- The backend does not persist user or conversation information. Provider requests include only the user's current message, selected language, and a short conversation history.
- Credential pattern detection is a basic safety net and cannot identify every sensitive detail.
- This prototype makes no real payments, applications, eligibility checks, or external submissions.


## Submission notes

JANASETU's product direction is a hands-free, voice-first personal assistant with real task execution as its long-term goal. This repository is an incremental prototype, not a finished cross-device assistant. The next engineering milestones are: (1) improve and test multilingual speech recognition and voice session state; (2) implement a signed, authenticated Windows desktop agent with a narrow allow-list; (3) build a Kotlin Android companion using supported Android APIs and explicit permissions; (4) add secure device pairing and task-result verification. Destructive, financial, messaging, and personal-data actions must require explicit confirmation.
