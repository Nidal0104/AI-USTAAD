# ⬡ ExamForge — AI Exam Paper Generator

> Generate Bloom's Taxonomy-aligned exam papers from topics or uploaded notes using Groq's LLaMA model.

---

## 📁 Project Structure

```
project/
├── index.html          → Main UI
├── style.css           → Premium dark-academic styling
├── script.js           → Frontend logic
├── api/
│   └── generate.js     → Vercel Serverless Function (Groq API)
├── package.json        → Node.js project config
├── vercel.json         → Vercel deployment config
└── README.md
```

---

## 🚀 Deploy to Vercel (3 Steps)

### Step 1 — Get a Groq API Key
1. Go to [console.groq.com](https://console.groq.com)
2. Sign up / log in
3. Navigate to **API Keys** → **Create API Key**
4. Copy the key (starts with `gsk_...`)

### Step 2 — Deploy
```bash
# Install Vercel CLI (once)
npm install -g vercel

# In your project folder:
vercel

# Follow prompts — link to your Vercel account
```

### Step 3 — Add Environment Variable
In your Vercel dashboard:
1. Go to your project → **Settings** → **Environment Variables**
2. Add: `GROQ_API_KEY` = `gsk_your_key_here`
3. Set for **Production**, **Preview**, and **Development**
4. Redeploy: `vercel --prod`

---

## 🔐 Security Notes

- The API key is **NEVER** stored in frontend code
- Key lives in `process.env.GROQ_API_KEY` (server-side only)
- Frontend only calls `/api/generate` — never Groq directly
- No key is visible in browser DevTools

---

## ✨ Features

| Feature | Details |
|---|---|
| Input Modes | Topics only, Topics + Subtopics, Upload notes |
| Question Types | MCQs, Short, Long, Full Exam Paper |
| Bloom's Taxonomy | All 6 levels tagged per question |
| Answer Key | Separate download, never mixed with paper |
| Difficulty | Easy / Medium / Hard / Mixed |
| Languages | English, Urdu, Arabic |
| Download | Question Paper + Answer Key as .txt files |

---

## 🧠 Model Used

- **Model**: `llama-3.3-70b-versatile` (via Groq)
- Fast inference, high-quality academic output
- No hallucination mode when notes are provided

---

## 💻 Local Development

```bash
# Install dependencies
npm install

# Run locally with Vercel Dev
vercel dev
```

Set your Groq API key in a `.env.local` file:
```
GROQ_API_KEY=gsk_your_key_here
```

---

## 📄 License

MIT — Free to use and modify.
testing deployment
