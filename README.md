# AI Overview FAQ Generator

Upload an AI Overview CSV → describe your focus → generate FAQ questions, answers, and ready-to-paste JSON-LD schema.

Supports **Claude** (claude-opus-4-5), **ChatGPT** (gpt-4o), and **Gemini** (gemini-2.0-flash). Users bring their own API keys — nothing is stored server-side.

---

## Deploy to Netlify (3 steps)

### Option A — Netlify Drop (fastest, no account needed)
1. Go to [app.netlify.com/drop](https://app.netlify.com/drop)
2. Drag the entire `faq-generator` folder onto the page
3. Done — Netlify gives you a live URL instantly

### Option B — GitHub + Netlify (recommended for updates)
1. Push this folder to a GitHub repo
2. Log in to [netlify.com](https://netlify.com) → **Add new site → Import from Git**
3. Select your repo. Netlify auto-detects `netlify.toml`:
   - **Build command:** *(leave blank)*
   - **Publish directory:** `public`
   - **Functions directory:** `netlify/functions`
4. Click **Deploy site**

### Option C — Netlify CLI
```bash
npm install
npx netlify deploy --prod
```

---

## Local Development
```bash
npm install
npx netlify dev
# Opens at http://localhost:8888
```

---

## How It Works
- All AI calls go through the Netlify serverless function at `netlify/functions/generate.js`
- The function forwards the user's API key to whichever provider they selected
- **API keys are never logged or stored** — they exist only in the function's memory during a single request
- Keys are kept in `sessionStorage` in the browser (cleared when the tab closes)

---

## File Structure
```
faq-generator/
├── netlify.toml                  # Netlify config
├── package.json
├── public/
│   └── index.html                # The entire frontend (single file)
└── netlify/
    └── functions/
        └── generate.js           # Serverless function — API proxy
```
