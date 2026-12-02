
import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { createEvidenceReport } from "./services/evidenceEngine.js";
import { calculateSeverity } from "./services/severityEngine.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

const PORT = process.env.PORT || 3000;
const OLLAMA_URL = process.env.OLLAMA_URL || "http://127.0.0.1:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen2.5:3b";

// Middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.static(path.join(__dirname, "public")));

// ==========================================
// HEALTH CHECK API
// ==========================================

app.get("/api/health", async (req, res) => {
    let ollamaConnected = false;
    let modelAvailable = false;

    try {
        const response = await fetch(`${OLLAMA_URL}/api/tags`, {
            signal: AbortSignal.timeout(5000)
        });

        if (response.ok) {
            ollamaConnected = true;

            const data = await response.json();
            const models = data.models || [];

            modelAvailable = models.some(
                model => model.name === OLLAMA_MODEL ||
                    model.name.startsWith(`${OLLAMA_MODEL}:`)
            );
        }
    } catch (error) {
        console.error("Ollama health check failed:", error.message);
    }

    res.json({
        success: true,
        server: "running",
        ollamaConnected,
        modelAvailable,
        model: OLLAMA_MODEL,
        timestamp: new Date().toISOString()
    });
});

// ==========================================
// AI INCIDENT ANALYSIS API
// ==========================================

app.post("/api/analyze", async (req, res) => {
    try {
        const { incident } = req.body;

        if (!incident || typeof incident !== "string") {
            return res.status(400).json({
                success: false,
                error: "Incident information is required."
            });
        }

        const prompt = `
You are CargoMind AI, a logistics incident analysis assistant.

Analyze the following incident using ONLY the information supplied.

STRICT RULES:
1. Never invent shipment details.
2. Never invent causes, locations, dates, or delivery estimates.
3. Clearly identify information that is missing.
4. Separate reported facts from assumptions.
5. If something cannot be confirmed, say "Not provided" or "Unverified".
6. Give practical recommendations based only on the available information.

Use this structure:

### Incident Summary
### Reported Information
### Missing Information
### Possible Risks
### Recommended Actions
### Verification Status

Incident information:
${incident}
`;

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 120000);

        let ollamaResponse;

        try {
            ollamaResponse = await fetch(`${OLLAMA_URL}/api/chat`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    model: OLLAMA_MODEL,
                    messages: [
                        {
                            role: "user",
                            content: prompt
                        }
                    ],
                    stream: false
                }),
                signal: controller.signal
            });
        } finally {
            clearTimeout(timeout);
        }

        if (!ollamaResponse.ok) {
            const errorText = await ollamaResponse.text();

            console.error("Ollama error:", errorText);

            return res.status(503).json({
                success: false,
                error: "Ollama could not process the incident. Check that the model is installed and running."
            });
        }

        const data = await ollamaResponse.json();

        const analysis = data.message?.content;

        if (!analysis) {
            return res.status(500).json({
                success: false,
                error: "The AI returned an empty analysis."
            });
        }

        return res.json({
            success: true,
            analysis,
            model: OLLAMA_MODEL,
            createdAt: new Date().toISOString()
        });

    } catch (error) {
        console.error("AI analysis error:", error);

        return res.status(500).json({
            success: false,
            error: error.name === "AbortError"
                ? "AI analysis timed out."
                : "Unable to analyze the incident."
        });
    }
});

// ==========================================
// DETERMINISTIC INCIDENT ASSESSMENT API
// ==========================================

app.post("/api/incident-assessment", (req, res) => {
    try {
        const incident = req.body;

        if (
            !incident ||
            typeof incident.description !== "string" ||
            !incident.description.trim()
        ) {
            return res.status(400).json({
                success: false,
                error: "Incident description is required."
            });
        }

        const evidence = createEvidenceReport(incident);
        const severity = calculateSeverity(incident);

        return res.status(200).json({
            success: true,
            incidentId: incident.id || "UNKNOWN",
            shipmentId: incident.shipmentId || "UNKNOWN",
            evidence,
            severity,
            createdAt: new Date().toISOString()
        });

    } catch (error) {
        console.error("Incident assessment error:", error);

        return res.status(500).json({
            success: false,
            error: "Unable to assess incident."
        });
    }
});

// ==========================================
// ERROR HANDLER
// ==========================================

app.use((err, req, res, next) => {
    console.error("Server error:", err);

    res.status(500).json({
        success: false,
        error: "Internal server error."
    });
});

// ==========================================
// START SERVER
// ==========================================

app.listen(PORT, () => {
    console.log("------------------------------------");
    console.log("CargoMind AI Server Started");
    console.log(`Server: http://localhost:${PORT}`);
    console.log(`AI Model: ${OLLAMA_MODEL}`);
    console.log(`Ollama: ${OLLAMA_URL}`);
    console.log("------------------------------------");
});
