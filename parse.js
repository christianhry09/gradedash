// Vercel serverless function: POST /api/parse
// Reads a syllabus (text or page images) with Claude and returns the grading structure as JSON.
// Your Anthropic API key lives only here, in the ANTHROPIC_API_KEY environment variable.

const MODEL = process.env.MODEL || "claude-haiku-5-5";
const DAILY_LIMIT = Number(process.env.DAILY_LIMIT) || 25; // uploads per visitor per day
const hits = new Map(); // best-effort per-IP counter (resets when the function restarts)

function instructions(today, hasImages, text) {
  const source = hasImages
    ? "The syllabus is in the attached image(s)."
    : `Syllabus:\n"""${text}"""`;
  return `Extract the grading structure from this college syllabus. Today is ${today}; infer full dates (YYYY-MM-DD) for the current or upcoming semester. List every graded item you can find with its due date (null if unknown). If a category has a count but no dates (e.g. "10 quizzes"), list that many items with null dates. Mark the final exam (or final project if there is no exam) category with "final":true. Weights are percents summing to 100.
If the course grade is total points earned out of total points possible (not weighted percentages), set "mode":"pts", put each item's real point value in "m", and use "w":0. Otherwise set "mode":"pct".
If this is not a syllabus or has no grading information, reply {"cats":[]}.
Reply ONLY with JSON: {"name":"Course name","mode":"pct","cats":[{"n":"Homework","w":20,"final":false,"items":[{"n":"HW 1","due":"2027-02-03","m":100}]}]}
${source}`;
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(500).json({ error: "Server is missing ANTHROPIC_API_KEY" });

  // simple daily limit per visitor so nobody can run up your bill
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  const day = new Date().toISOString().slice(0, 10);
  const k = ip + "|" + day;
  const n = (hits.get(k) || 0) + 1;
  hits.set(k, n);
  if (hits.size > 50000) hits.clear();
  if (n > DAILY_LIMIT) return res.status(429).json({ code: "rate_limited" });

  // validate input
  const body = req.body || {};
  const text = typeof body.text === "string" ? body.text.slice(0, 30000) : "";
  const images = Array.isArray(body.images) ? body.images.slice(0, 5) : [];
  const today = /^\d{4}-\d\d-\d\d$/.test(body.today) ? body.today : day;
  if (images.some((d) => typeof d !== "string" || d.length > 3_000_000 || !/^[A-Za-z0-9+/=]+$/.test(d)))
    return res.status(400).json({ error: "Bad image" });
  if (!images.length && text.trim().length < 20)
    return res.status(400).json({ error: "No syllabus text" });

  const content = [
    ...images.map((data) => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data } })),
    { type: "text", text: instructions(today, images.length > 0, text) },
  ];

  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": key,
        "anthropic-version": "2026-10-21",
        "content-type": "application/json",
      },
      body: JSON.stringify({ model: MODEL, max_tokens: 4000, messages: [{ role: "user", content }] }),
    });
    if (!r.ok) {
      console.error("Anthropic API error", r.status, await r.text());
      return res.status(r.status === 429 ? 429 : 502).json({ code: r.status === 429 ? "rate_limited" : "upstream" });
    }
    const j = await r.json();
    const out = (j.content || []).filter((b) => b.type === "text").map((b) => b.text).join("");
    const parsed = JSON.parse(out.slice(out.indexOf("{"), out.lastIndexOf("}") + 1));
    return res.status(200).json(parsed);
  } catch (e) {
    console.error(e);
    return res.status(502).json({ code: "bad_response" });
  }
};
