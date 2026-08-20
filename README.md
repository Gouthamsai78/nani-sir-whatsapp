# Natural Star Nani — AI Chat (WhatsApp-style)

A pixel-faithful WhatsApp-style chat where **Natural Star Nani** (the *Pakkinti Abbayi* of Telugu cinema) answers your questions using the **Google Gemini API**.

- 🟢 Looks exactly like WhatsApp — doodle wallpaper, bubble tails, double blue ticks, "typing…" indicator, dark/light themes.
- 🎭 The AI persona is tuned with the system prompt in [`ai_studio_code.txt`](./ai_studio_code.txt) (fetchable & editable, with a built-in fallback copy).
- 🔑 **Your Gemini API key is entered in the browser UI** and never leaves your browser (stored in `localStorage`).
- 🚀 Pure static site — deploys to Vercel in seconds.

## Files

```
index.html        → chat UI (header, chat, composer, settings, about)
styles.css        → WhatsApp-faithful styles (dark + light themes)
ai_studio_code.txt→ Nani persona system prompt (edit this to change his personality)
OIP.webp          → Nani avatar
js/config.js      → models list, defaults, fallback persona, quick questions
js/gemini.js      → Gemini REST client (streaming + fallback)
js/chat.js        → bubbles, ticks, typing indicator, chat memory
js/settings.js    → settings modal: API key, model picker, theme
vercel.json       → static-site config
```

## Run locally

Serve the folder over HTTP (streaming + the persona file need a server, not `file://`):

```bash
npx serve .
# or
python -m http.server 8080
```

Then open `http://localhost:3000` (or `:8080`).

## Get a Gemini API key

1. Go to <https://aistudio.google.com/apikey>
2. Click **Create API key** (free tier available).
3. Open the chat → menu (⋮) → **Settings** → paste the key → **Save**.

## Choose a model

In **Settings → Model** you can pick a preset or type any model name (e.g. `gemini-2.5-flash`, `gemini-3.5-flash-lite`).

> If a model name is wrong/unavailable, Nani will show the exact API error so you can switch.

## Deploy to Vercel

### Option A — Drag & drop (fastest)
1. Go to <https://vercel.com/new>
2. Drag this entire folder into the upload area.
3. Click **Deploy**. Done. 🎉

### Option B — Vercel CLI
```bash
npm i -g vercel
vercel          # logs in, detects a static site
vercel --prod   # deploys
```

### Option C — GitHub
1. Push this folder to a GitHub repo.
2. Import the repo at <https://vercel.com/new> (Framework Preset: **Other**). Vercel serves `index.html` automatically.

## Customize Nani

- **Personality** → edit [`ai_studio_code.txt`](./ai_studio_code.txt). The app loads it live; the copy in `js/config.js` is only a fallback.
- **Quick questions** → edit `SUGGESTIONS` in `js/config.js`.
- **Welcome message** → edit `WELCOME` in `js/config.js`.
- **Avatar** → replace `OIP.webp` with any square image (keep the filename or update `AVATAR` in `js/config.js`).

## Notes

- The API key is stored in your browser's `localStorage`. That's ideal for a personal demo; do **not** put a paid/shared key here.
- This is an unofficial fan tribute. Nani (Ghanta Naveen Babu) isn't actually reading your messages — the AI is. 😄