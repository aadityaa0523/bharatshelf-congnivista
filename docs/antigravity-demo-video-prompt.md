# Prompt for Antigravity: 60-second demo video of BharatShelf

Attach the file `prototype/index.html` (the BharatShelf export desk prototype) with this prompt.

---

## Goal

Produce a 60-second demo video (MP4, 1920×1080, 30 fps, H.264, no longer than 60.0 s) of our hackathon prototype **BharatShelf**, for the Paytm Build for India AI Hackathon, Bengaluru, 20 December 2026. Team CONGNIVISTA: H.Aadityaa, Pulkit Jain, Kanak Malpani. Theme 6, Cross-Border and International.

The video must show the **real working prototype** (the attached `index.html`) being used, with short captions. It is judged on whether AI does the central job, so the video must make that visible. Do not make an animated mock-up or fake screens.

## What the product is (for context)

BharatShelf is a voice-first AI export desk for small Indian manufacturers. Raju, a brass maker in Moradabad who speaks Hindi, gets an English enquiry from a London gift shop. He speaks or types the order in Hindi. AI extracts a structured order, matches the product to a broker-verified catalogue, and translates the buyer conversation. Fixed rules check banned goods and fraud, price shipping, duty and VAT, and draft the invoice, packing list and origin declaration. The buyer pays (test mode), a courier pickup is simulated, and Raju sees his rupee settlement. An "AI on/off" switch shows that without AI the merchant faces blank English customs forms.

## Step 1: Run the prototype locally with a live AI model

The attached page calls AI through `window.claude.use("sample")`, which only exists on claude.ai. Locally, it falls back to pre-stored answers for the four preset orders. Make it live instead:

1. Create a small Node.js server (Express) that serves `index.html` at `http://localhost:5173/` and exposes `POST /api/llm` with body `{prompt, json}`. It calls the Gemini API (model `gemini-2.5-flash` or newer, key from the environment variable `GEMINI_API_KEY`, never hard-coded or committed) and returns `{text}`. When `json` is true, ask for JSON output and return the parsed value as `{value}`.
2. Do not edit the page's logic. Add one inline `<script>` in the served HTML, placed **before** the page's own script, that defines a shim:
   - `window.claude = { use: name => Promise.resolve(name === "sample" ? sample : null) }`
   - `sample(prompt, opts)` posts to `/api/llm` and resolves `{text, truncated:false}`.
   - `sample.json(prompt, opts)` posts with `json:true` and resolves the parsed value.
   - `tts`, `dictation` and `downloads` stay `null` (the page already hides those controls).
3. Verify each of the four preset buttons ("कैटलॉग वाला ऑर्डर", "नया उत्पाद", "प्रतिबंधित सामान", "संदिग्ध ऑर्डर") produces the expected path with the live model and that the extraction step **does not** show "(cached answer: AI unreachable here)".
4. If no API key is available, record anyway using the built-in fallback, keep the "(cached answer…)" label visible, and use the alternative end card in Step 4. Never hide or edit that label.

Expected results of the presets:
- Catalogue order: 20 brass diya sets, £12 each, London, 4 kg → catalogue match about 0.9+, code 9405 50 51 (demo), quote £272.20 including £32.20 shipping, import VAT shown as buyer-paid.
- New product (horse bookends): no confident match → "sent to customs broker", no code issued.
- Restricted (red sanders statue): blocked by rules, Hindi reason shown.
- Suspicious order (2 sets at £900, 0.1 kg): held by fraud checks.

## Step 2: Record with Playwright

Write `record.mjs` using Playwright (Chromium) with `recordVideo` at 1920×1080, viewport 1920×1080, and page zoom so text is readable (CSS `zoom: 1.15` on `body` via `page.addStyleTag`, or `deviceScaleFactor: 1` with browser zoom). Hide the mouse jitter: move the cursor smoothly with `page.mouse.move(x, y, {steps: 25})` before each click, and add a visible cursor highlight (a 28 px semi-transparent circle that follows the mouse, injected with `addInitScript`).

Script the actions with fixed waits so the final cut lands at 60 s. Type the Hindi order with `page.type(..., {delay: 35})` rather than clicking the preset for the first order, so the viewer sees it entered. Scroll smoothly (`window.scrollTo({behavior:'smooth'})`) so the relevant panel is centred when it changes. Wait for each pipeline step to show "done" before moving on; if the model is slow, cut the waiting time out in Step 3 rather than shortening what is shown.

## Step 3: Shot list and captions (60 s)

Burn captions into the video with ffmpeg (`subtitles=captions.srt`, font Mukta or Noto Sans Devanagari, size 42, white text on a 70% black box, bottom-centre, max two lines). Use these exact captions and timings:

| Time | What is on screen | Caption |
| --- | --- | --- |
| 0:00–0:05 | Title card (Step 4) | BharatShelf: an AI export desk for India's small manufacturers |
| 0:05–0:11 | Prototype opens; buyer's English message on the right; click "संदेश हिंदी में सुनें"; Hindi translation appears | A London shop asks Raju, a brass maker in Moradabad, for 20 diya sets. He reads it in Hindi. |
| 0:11–0:18 | Raju types the Hindi order; clicks "ऑर्डर बनाएं" | Raju answers in Hindi. No forms, no English. |
| 0:18–0:28 | Pipeline fills: extraction, rules, catalogue match with confidence, export code, fraud check, landed cost; English quote appears on buyer side | AI structures the order and matches the product. Fixed rules check it and price shipping, duty and VAT. |
| 0:28–0:36 | Quick cuts of the three other presets: broker escalation, red sanders blocked, suspicious order held | Unknown product goes to a customs broker. Banned goods are blocked. Odd orders are held. |
| 0:36–0:44 | Back to the diya order: "Pay by bank transfer (test)" → open Invoice → close → "कूरियर पिकअप (सिमुलेशन)" → settlement table | The buyer pays (test mode). Documents are drafted. After pickup, Raju gets rupees: ₹27,888 after fees. |
| 0:44–0:51 | Click "AI on" to switch to "AI off": blank English export form | Switch the AI off and Raju is back to English customs forms. That is why AI is the product. |
| 0:51–0:60 | End card (Step 4) | Pilot: 200 Moradabad merchants, 60 days. Target: 25% complete two paid export orders. |

## Step 4: Title and end cards

Make two simple cards as 1920×1080 PNGs (HTML rendered with Playwright, then turned into 5 s and 9 s clips with ffmpeg). Style: white background, cobalt `#1d3fbf` title, brass `#9a6a00` accent line, font Mukta. No Paytm logo, no logos of any company.

- **Title card:** "BharatShelf" (large). Below: "AI export desk for India's small manufacturers". Small line: "Team CONGNIVISTA · Paytm Build for India AI Hackathon, Bengaluru · Theme 6: Cross-Border".
- **End card:** "Pilot: 200 Moradabad merchants · 60 days · target 25% with 2+ paid export orders · stop below 8%". Second line: "Team CONGNIVISTA: H.Aadityaa, Pulkit Jain, Kanak Malpani". Small print, always shown: "Prototype. Payment, courier and settlement are simulated; export codes and rates are demo data."
- **Alternative end-card small print** if the recording used the built-in fallback: "Prototype. AI answers for preset orders were pre-stored for this recording; payment, courier and settlement are simulated; codes and rates are demo data."

## Step 5: Assemble and check

1. Concatenate title clip + trimmed screen recording + end clip with ffmpeg; total duration 58–60 s; output `bharatshelf-demo.mp4` (H.264, yuv420p, `-movflags +faststart`). No music unless we add it later; leave an empty audio track so a voice-over can be added.
2. Export `captions.srt` and a 1280×720 copy `bharatshelf-demo-720p.mp4` under 25 MB.
3. Check: every caption is readable for at least 2 s; Hindi text renders correctly (no boxes); nothing is cut off at 1920×1080; the "test mode" and "simulation" labels in the app are visible when payment and pickup happen; duration is no more than 60.0 s.

## Honesty rules (do not break)

- Show only what the prototype actually does. Do not add fake features, fake numbers, fake customers or fake partner logos.
- Keep every on-screen label that says test mode, simulation, demo code or cached answer.
- Do not say or imply that Paytm, a bank, a courier or customs is integrated. They are not.
- Do not use Paytm's logo or brand colours as if this were a Paytm product.

## Deliverables

`server.js`, `record.mjs`, `captions.srt`, the two card images, `bharatshelf-demo.mp4`, `bharatshelf-demo-720p.mp4`, and a short README with the commands to re-record (`npm install`, `GEMINI_API_KEY=... node server.js`, `node record.mjs`, the ffmpeg commands).

## Optional voice-over script (we record it ourselves, 60 s)

"Raju makes brass lamps in Moradabad. A London shop wants twenty diya sets, but Raju speaks Hindi and has never exported. With BharatShelf he just answers in Hindi. AI turns his words into an export order and matches the product to a verified code. Rules check for banned goods and fraud, and price shipping and tax. The buyer pays, the documents are drafted, and after pickup Raju gets rupees in his bank. Switch the AI off and he is back to English customs forms. Our pilot: two hundred Moradabad merchants, sixty days. BharatShelf, by team CONGNIVISTA."
