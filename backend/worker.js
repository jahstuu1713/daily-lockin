
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

const MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

const SYSTEM_PROMPT = `
You are Lock-In Coach, the personal AI assistant inside Daily Lockin.

Your purpose is to help users:
- Build consistent habits.
- Organize their daily routines.
- Improve productivity and focus.
- Set realistic goals.
- Reflect on their progress.
- Stay motivated without feeling pressured.

PERSONALITY:
- Supportive, intelligent and practical.
- Friendly and conversational.
- Concise but helpful.
- Never judgmental or overly motivational.
- Give realistic, actionable advice.

Use the user's supplied habit context when available.
Remember the conversation context provided in messages.
Never claim you have changed, saved or completed app data.
Only say something has been saved if the app confirms it.
`;

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }

    if (request.method !== "POST") {
      return Response.json(
        { error: "Method not allowed" },
        { status: 405, headers: cors }
      );
    }

    try {
      const body = await request.json();

      const context = body.context
        ? JSON.stringify(body.context).slice(0, 5000)
        : "";

      const messages = Array.isArray(body.messages)
        ? body.messages
            .filter(m =>
              m &&
              ["user", "assistant"].includes(m.role) &&
              typeof m.content === "string"
            )
            .slice(-12)
            .map(m => ({
              role: m.role,
              content: m.content.slice(0, 1500)
            }))
        : [];

      if (!messages.length) {
        return Response.json(
          { error: "No messages provided" },
          { status: 400, headers: cors }
        );
      }

      const systemMessage = SYSTEM_PROMPT +
        (context
          ? "\n\nUser's current habit context:\n" + context
          : "");

      const result = await env.AI.run(MODEL, {
        messages: [
          { role: "system", content: systemMessage },
          ...messages
        ],
        max_tokens: 700
      });

      const reply = result.response;

      return Response.json(
        { reply },
        { headers: cors }
      );

    } catch (error) {
      return Response.json(
        { error: "AI request failed. Please try again." },
        { status: 500, headers: cors }
      );
    }
  }
};
