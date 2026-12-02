# CargoMind AI — Local Ollama edition

CargoMind AI is a logistics-operations dashboard prototype with an Express backend and local AI incident analysis powered by Ollama. The existing dashboard, sample shipment/incident views, navigation, analytics, document list, and settings are retained. Shipment and document data in this starter are illustrative in-browser demo data; they are not connected to a persistent database or live carrier feeds.

## Requirements

- Node.js 20 or newer (Node 22 recommended)
- Ollama for Windows/macOS/Linux: https://ollama.com/download
- A local model such as `qwen2.5:3b`

## Setup

1. Extract the ZIP and open the `cargomind-ai-starter` folder in VS Code.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env` (PowerShell):

   ```powershell
   Copy-Item .env.example .env
   ```

   Edit `.env` if your Ollama URL or model differs:

   ```env
   PORT=3000
   OLLAMA_BASE_URL=http://127.0.0.1:11434
   OLLAMA_MODEL=qwen2.5:3b
   ```

4. Install/start Ollama, then download the model:

   ```bash
   ollama pull qwen2.5:3b
   ```

5. Start the application:

   ```bash
   npm start
   ```

6. Visit http://localhost:3000.

Keep the terminal running. Ollama must also be running locally. No OpenAI key or cloud AI subscription is required.

## Verify

In a second terminal:

```powershell
Invoke-RestMethod http://localhost:3000/api/health
```

A healthy response reports `ok: true`, `aiProvider: Ollama`, `ollamaConnected: true`, and `modelAvailable: true`.

Test incident analysis:

```powershell
$body = @{ incident = "Shipment SHP-2047 is delayed by 8 hours because of severe weather near the transfer hub." } | ConvertTo-Json
Invoke-RestMethod -Uri http://localhost:3000/api/analyze -Method Post -ContentType "application/json" -Body $body
```

## API

- `GET /api/health` — checks Ollama connectivity and whether the configured model is available.
- `POST /api/analyze` — accepts `{ "incident": "..." }` and returns Markdown analysis from the configured local model.

## Notes and limitations

- The AI analysis is generated from the incident description supplied by the dashboard. It does not access live shipment telemetry, carrier systems, weather services, or customs systems.
- The dashboard's shipment, incident, activity, and document records remain sample/demo data. New shipment changes are in-memory only and reset when the page is refreshed.
- This is a local development prototype, not a production deployment. Before exposing it to a network, add authentication, authorization, rate limiting, persistent storage, audit logging, upload validation/scanning, and operational monitoring.
- Keep `.env` private; it is excluded by `.gitignore`.
