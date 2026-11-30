// Optional Cloudflare Worker proxy for an OpenAI-compatible Chat Completions API.
// Deploy separately from GitHub Pages. Store AI_API_KEY as a Worker secret.
// Set AI_API_URL and AI_MODEL as Worker environment variables.
// Never put provider API keys in index.html, GitHub, or the browser.

const cors = {
  "Access-Control-Allow-Origin": "*", // For personal use; restrict to your Pages origin before sharing publicly.
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { ...cors, "Content-Type": "application/json" }
});

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    if (request.method !== "POST") return json({ error: "Use POST." }, 405);
    if (!env.AI_API_KEY || !env.AI_API_URL || !env.AI_MODEL) return json({ error: "Backend is not configured." }, 503);
    try {
      const body = await request.json();
      if (!Array.isArray(body.messages) || body.messages.length > 12) return json({ error: "Invalid messages." }, 400);
      const safeMessages = body.messages.map(m => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: String(m.content || "").slice(0, 1500)
      }));
      const context = body.context && typeof body.context === "object" ? body.context : {};
      const system = "You are Lock-In Coach, a supportive productivity and habit-building assistant. Be practical, kind, concise, and non-judgmental. Help with realistic routines, study planning, consistency, reflection, and habit tracking. Never shame the user or encourage extreme routines. Treat the supplied habit context as private user data and use only what is relevant. Do not claim to have changed or saved app data.";
      const upstream = await fetch(env.AI_API_URL, {
        method: "POST",
        headers: { "Authorization": `Bearer ${env.AI_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: env.AI_MODEL,
          messages: [{ role: "system", content: system + "\nCurrent app context: " + JSON.stringify(context).slice(0, 3000) }, ...safeMessages],
          temperature: 0.6,
          max_tokens: 450
        })
      });
      if (!upstream.ok) return json({ error: "AI provider request failed." }, 502);
      const result = await upstream.json();
      const reply = result?.choices?.[0]?.message?.content;
      if (typeof reply !== "string") return json({ error: "Unexpected AI provider response." }, 502);
      return json({ reply });
    } catch (error) {
      return json({ error: "Could not process the request." }, 400);
    }
  }
};
