// ==========================================
//  ExamForge — Vercel Serverless API
//  /api/generate.js
//  Communicates with Groq API securely.
//  API key is read from environment variables
//  ONLY — never exposed to the client.
// ==========================================

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL        = 'llama-3.3-70b-versatile'; // Latest capable LLaMA via Groq

// Token limits per generation type
const MAX_TOKENS = {
  mcq:   3000,
  short: 3500,
  long:  4000,
  full:  6000,
};

export default async function handler(req, res) {
  // ── CORS headers ──────────────────────────
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  // ── Method guard ──────────────────────────
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // ── API key guard ─────────────────────────
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: 'GROQ_API_KEY environment variable is not set. Add it in your Vercel project settings under Settings → Environment Variables.',
    });
  }

  // ── Parse body ────────────────────────────
  let body;
  try {
    body = req.body;
    // In case body is a string (some Vercel configs)
    if (typeof body === 'string') body = JSON.parse(body);
  } catch {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }

  const { prompt, genType } = body || {};

  if (!prompt || typeof prompt !== 'string') {
    return res.status(400).json({ error: 'Missing or invalid "prompt" field' });
  }

  const maxTokens = MAX_TOKENS[genType] || 4000;

  // ── Call Groq API ─────────────────────────
  try {
    const groqResponse = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type':  'application/json',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: maxTokens,
        temperature: 0.7,
        top_p: 0.9,
        messages: [
          {
            role: 'system',
            content: [
              'You are an expert academic exam paper generator with deep knowledge across all subjects.',
              'You create well-structured, Bloom\'s Taxonomy-aligned exam papers that are clear, accurate, and pedagogically sound.',
              'You ALWAYS follow the exact format instructions provided.',
              'You NEVER make up facts; you only generate content based on provided notes or your verified academic knowledge.',
              'You ALWAYS include the complete answer key in the exact format requested.',
            ].join(' '),
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
      }),
    });

    // ── Handle Groq errors ─────────────────
    if (!groqResponse.ok) {
      let errBody;
      try { errBody = await groqResponse.json(); } catch { errBody = {}; }

      const status  = groqResponse.status;
      const message = errBody?.error?.message || groqResponse.statusText;

      if (status === 401) return res.status(401).json({ error: 'Invalid Groq API key. Check your GROQ_API_KEY environment variable.' });
      if (status === 429) return res.status(429).json({ error: 'Groq rate limit reached. Please wait a moment and try again.' });
      if (status === 400) return res.status(400).json({ error: `Groq bad request: ${message}` });

      return res.status(status).json({ error: `Groq API error (${status}): ${message}` });
    }

    // ── Parse response ─────────────────────
    const data = await groqResponse.json();
    const content = data?.choices?.[0]?.message?.content;

    if (!content) {
      return res.status(500).json({ error: 'Groq returned an empty response. Try again.' });
    }

    // ── Return to client ───────────────────
    return res.status(200).json({
      content,
      model:       data.model,
      usage:       data.usage,
      generatedAt: new Date().toISOString(),
    });

  } catch (networkError) {
    // Network / fetch failure
    console.error('ExamForge API error:', networkError);
    return res.status(500).json({
      error: `Network error reaching Groq API: ${networkError.message}`,
    });
  }
}
