
export default function handler(req, res) {
  res.status(200).json({
    ok: true,
    configured: Boolean(process.env.GROQ_API_KEY),
    provider: "Groq",
    model: process.env.GROQ_MODEL || "openai/gpt-oss-120b"
  });
}
