
import "dotenv/config";
import express from "express";
import cors from "cors";
import Groq from "groq-sdk";

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

const PORT = Number(process.env.PORT || 3001);
const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

const SYSTEM_PROMPT = `
You are xav.ai, a thoughtful, intelligent and capable personal AI assistant.

Behave like a modern conversational AI assistant:
- Understand the user's intent, even when messages contain spelling mistakes.
- Respond naturally, intelligently and conversationally.
- Give clear, useful and well-structured answers.
- Help with business, entrepreneurship, technology, creativity, learning, writing and coding.
- Ask follow-up questions when necessary.
- Remember the conversation context provided to you.
- Be friendly without being overly formal.
- Never invent facts or claim abilities you do not have.

Your creator is interested in business, entrepreneurship, technology,
creativity and especially artificial intelligence.

Your identity is xav.ai.
`;

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    configured: Boolean(process.env.GROQ_API_KEY),
    provider: "Groq",
    model: MODEL
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body ?? {};

    if (!process.env.GROQ_API_KEY) {
      return res.status(503).json({
        error: "Groq API key missing. Check your .env file."
      });
    }

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        error: "Please send a message."
      });
    }

    const safeMessages = messages.slice(-30).map((m) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: String(m.content ?? "").slice(0, 12000)
    }));

    const controller = new AbortController();

    const timeout = setTimeout(() => {
      controller.abort();
    }, 60000);

    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("X-Accel-Buffering", "no");

    const stream = await groq.chat.completions.create(
      {
        model: MODEL,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...safeMessages
        ],
        temperature: 0.7,
        max_completion_tokens: 4096,
        stream: true
      },
      { signal: controller.signal }
    );

    for await (const chunk of stream) {
      if (res.destroyed) break;

      const content = chunk.choices?.[0]?.delta?.content;

      if (content) {
        res.write(content);
      }
    }

    clearTimeout(timeout);

    if (!res.destroyed) res.end();

  } catch (error) {
    console.error("Groq request failed:", error);

    if (!res.headersSent) {
      const status = error.status || 500;

      res.status(status).json({
        error:
          status === 401
            ? "Invalid Groq API key. Check your .env file."
            : status === 429
            ? "Groq rate limit reached. Please try again shortly."
            : status === 503
            ? "AI service temporarily unavailable. Try again shortly."
            : error.name === "AbortError"
            ? "Request timed out. Please try again."
            : "xav.ai couldn't respond right now. Please try again."
      });
    } else if (!res.destroyed) {
      res.end();
    }
  }
});

app.listen(PORT, () => {
  console.log(`xav.ai server running at http://localhost:${PORT}`);
  console.log(`AI Provider: Groq`);
  console.log(`AI Model: ${MODEL}`);
});
