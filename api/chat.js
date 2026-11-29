
import Groq from "groq-sdk";

const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";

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

Your identity is xav.ai.
`;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  if (!process.env.GROQ_API_KEY) {
    return res.status(503).json({
      error: "Groq API key missing. Configure GROQ_API_KEY in Vercel."
    });
  }

  const { messages } = req.body ?? {};

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "Please send a message." });
  }

  try {
    const groq = new Groq({
      apiKey: process.env.GROQ_API_KEY
    });

    const safeMessages = messages.slice(-30).map((m) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: String(m.content ?? "").slice(0, 12000)
    }));

    const stream = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        ...safeMessages
      ],
      temperature: 0.7,
      max_completion_tokens: 4096,
      stream: true
    });

    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");

    for await (const chunk of stream) {
      const content = chunk.choices?.[0]?.delta?.content;
      if (content) res.write(content);
    }

    return res.end();

  } catch (error) {
    console.error("Groq request failed:", error);

    if (!res.headersSent) {
      const status = error.status || 500;

      return res.status(status).json({
        error:
          status === 401
            ? "Invalid Groq API key."
            : status === 429
            ? "Groq rate limit reached. Try again shortly."
            : "xav.ai couldn't respond right now. Please try again."
      });
    }

    return res.end();
  }
}
