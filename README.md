# BharatShelf

A voice-first AI export desk for India's small manufacturers. A brass maker in Moradabad speaks an overseas order in Hindi; BharatShelf turns it into a priced, documented export order, talks to the buyer in English, and shows the rupee settlement.

Built by team CONGNIVISTA (H.Aadityaa, Pulkit Jain, Kanak Malpani) for the Paytm Build for India AI Hackathon, Bengaluru, 20 December 2026, Theme 6: Cross-Border and International.

This is a hackathon prototype. It is not a Paytm product. Export codes, rates and the sample buyer are demo data; payment, courier and settlement are simulated, and the app labels them on screen.

## Run it

Needs Node.js 20.12 or newer.

```
npm install
cp .env.example .env        # then put your Gemini API key in .env
npm start
```

Open http://localhost:5173 in Chrome or Edge.

- With `GEMINI_API_KEY` set, order extraction, catalogue matching and translation run live on Gemini.
- Without a key, the four preset orders still work from pre-stored answers, and the app says so.
- The microphone button appears in Chrome and Edge and listens in Hindi (`hi-IN`). Typed Hindi always works.
- `HOST=0.0.0.0` makes the app reachable from a phone on the same Wi-Fi, but it also lets anyone on that network use your API key through the server. Use it only on a network you trust.

## What the demo shows

1. The London shop's English message, read in Hindi.
2. Raju's Hindi order becomes a structured order (AI), passes the export and sanctions rules, matches the catalogue (AI), gets its export code from the verified catalogue, passes fraud checks, and is priced with shipping, duty and VAT (rules).
3. The buyer sees an English quote and pays in test mode; invoice, packing list and draft origin declaration open.
4. A simulated courier pickup shows the settlement in rupees.
5. Three guardrails: an unknown product goes to a customs broker, red sanders is blocked, a suspicious order is held.
6. The "AI on / AI off" switch shows the blank English forms the merchant faces without AI.

The "Matching benchmark" tab runs 30 synthetic Hindi, Hinglish and English phrases through the catalogue matcher and reports correct matches, broker escalations and confident wrong answers. It needs the live AI.

## Record the 60-second demo video

Needs ffmpeg on your PATH (Windows: `winget install Gyan.FFmpeg`). To use your installed Edge instead of Playwright's browser, set `PW_CHANNEL=msedge`.

```
npx playwright install chromium
npm start                    # keep it running in one terminal
npm run video                # in a second terminal
```

Output in `out/`: `bharatshelf-demo.mp4` (1920x1080, 60 s), `bharatshelf-demo-720p.mp4`, `captions.srt`, and the title and end cards. The recording follows this order: title card, Hindi enquiry, Hindi order, AI and rules pipeline, payment and settlement, guardrails, AI off, end card. If the AI is slow, the build speeds the recording up slightly to stay at 60 seconds and warns you; re-record if it looks rushed.

## Files

| Path | What it is |
| --- | --- |
| `public/index.html` | The prototype app (also published as a claude.ai artifact) |
| `server.js` | Local server: serves the app and connects it to Gemini, browser speech and downloads |
| `record/record.mjs` | Playwright script that records the demo and renders the cards |
| `record/build.mjs` | ffmpeg assembly into the final video |
| `record/cards/` | Title and end cards |
| `docs/one-page-submission.md` | Round 1 one-page idea submission (`npm run pdf` renders `docs/BharatShelf-OnePage-CONGNIVISTA.pdf`) |
| `docs/antigravity-demo-video-prompt.md` | Prompt for making the video with Antigravity instead |
| `test/` | `npm test`: checks the shim injection, JSON parsing and caption timing |

## Honesty notes

- The AI never invents an export code: codes come only from the catalogue, and anything below 0.80 confidence goes to a broker.
- Catalogue codes are demo values and must be verified by a licensed customs broker.
- No Paytm, bank, courier or customs system is connected.
