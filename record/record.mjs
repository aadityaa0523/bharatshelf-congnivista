// Records the 46-second middle of the demo video from the running app (npm start first),
// and renders the title and end cards. Writes out/frames/, out/frames.txt, out/title.png, out/end.png, out/marks.json.
import { chromium } from 'playwright';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const APP = process.env.APP_URL || 'http://localhost:5173/';
const OUT = fileURLToPath(new URL('../out/', import.meta.url));
const W = 1920, H = 1080, REC = 46;
const ORDER = 'लंदन की दुकान को 20 पीतल के दीया सेट, एक सेट 12 पाउंड, कुल 4 किलो का पार्सल';

// A visible cursor, outside <body> so the page zoom does not shift it.
const CURSOR = `addEventListener('DOMContentLoaded', () => {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;left:-50px;top:-50px;width:28px;height:28px;margin:-14px 0 0 -14px;border-radius:50%;background:rgba(200,144,31,.4);border:2px solid rgba(200,144,31,.95);pointer-events:none;z-index:2147483647;transition:transform .12s';
  document.documentElement.append(d);
  addEventListener('mousemove', e => { d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; }, true);
  addEventListener('mousedown', () => { d.style.transform = 'scale(.7)'; }, true);
  addEventListener('mouseup', () => { d.style.transform = ''; }, true);
});`;

await mkdir(OUT, {recursive: true});
const browser = await chromium.launch({channel: process.env.PW_CHANNEL}); // PW_CHANNEL=msedge uses installed Edge

// Cards
const card = await browser.newPage({viewport: {width: W, height: H}});
for (const name of ['title', 'end']) {
  await card.goto(new URL(`./cards/${name}.html`, import.meta.url).href);
  await card.evaluate(() => document.fonts.ready);
  await card.screenshot({path: OUT + `${name}.png`});
}
await card.close();

// Recording
// Frames come from the browser's screencast, so no Playwright video download is needed.
const ctx = await browser.newContext({viewport: {width: W, height: H}});
await ctx.addInitScript(CURSOR);
const page = await ctx.newPage();
await page.goto(APP);
await page.addStyleTag({content: 'body{zoom:1.15}'});
await page.evaluate(() => document.fonts.ready);
await page.mouse.move(W / 2, H / 2);
await rm(OUT + 'frames', {recursive: true, force: true});
await mkdir(OUT + 'frames');
const cdp = await ctx.newCDPSession(page);
const frames = [];
cdp.on('Page.screencastFrame', async f => {
  const file = `frames/${String(frames.length).padStart(5, '0')}.jpg`;
  frames.push({file, t: Date.now()});
  await writeFile(OUT + file, Buffer.from(f.data, 'base64'));
  await cdp.send('Page.screencastFrameAck', {sessionId: f.sessionId}).catch(() => {});
});
await cdp.send('Page.startScreencast', {format: 'jpeg', quality: 88, maxWidth: W, maxHeight: H});
await page.waitForTimeout(300);
const t0 = Date.now();

const now = () => (Date.now() - t0) / 1000;
async function until(s) {
  const ms = t0 + s * 1000 - Date.now();
  if (ms > 0) await page.waitForTimeout(ms);
  else if (ms < -300) console.warn(`  behind schedule by ${(-ms / 1000).toFixed(1)} s at ${s} s`);
}
async function click(sel) {
  const el = page.locator(sel).first();
  await el.scrollIntoViewIfNeeded();
  const b = await el.boundingBox();
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  await page.mouse.move(x, y, {steps: 20});
  await page.waitForTimeout(150);
  await page.mouse.click(x, y);
}
const scrollTo = async sel => {
  await page.evaluate(s => document.querySelector(s)?.scrollIntoView({behavior: 'smooth', block: 'center'}), sel);
  await page.waitForTimeout(700);
};
const waitFor = (fn, arg) => page.waitForFunction(fn, arg, {timeout: 45000});

const caps = [];
async function seg(at, text, fn) {
  await until(at);
  caps.push({start: now(), text});
  console.log(`${now().toFixed(1)} s  ${text}`);
  await fn();
}

await seg(0, 'A London shop asks Raju, a brass maker in Moradabad, for 20 diya sets. He reads it in Hindi.', async () => {
  await page.waitForTimeout(1200);
  await click('#bTranslate');
  await waitFor(() => !document.querySelector('#buyerMsgHi').textContent.includes('बटन दबाएं'));
});

await seg(6, 'Raju answers in Hindi. No forms, no English.', async () => {
  await click('#say');
  await page.keyboard.type(ORDER, {delay: 35});
  await click('#bRun');
});

await seg(13, 'AI structures the order and matches the product. Fixed rules check it and price shipping, duty and VAT.', async () => {
  await scrollTo('#steps');
  await waitFor(() => /done|needs review|blocked|held/.test(document.querySelector('#s-reply .st')?.textContent || '') || document.querySelector('#mOut .alert'));
  await page.waitForTimeout(1500);
  await scrollTo('#bOut');
});

await seg(23, 'The buyer pays (test mode). Documents are drafted. After pickup, Raju gets rupees in his bank.', async () => {
  await click('#bPay');
  await page.waitForTimeout(600);
  await click('[data-d="invoice"]');
  await page.waitForTimeout(2200);
  await click('#dlgClose');
  await click('#bPick');
  await scrollTo('#settle');
});

await seg(31, 'Unknown product goes to a customs broker. Banned goods are blocked. Odd orders are held.', async () => {
  for (const [i, at] of [[1, 31], [2, 34], [3, 36.5]]) {
    await until(at);
    await click(`[data-p="${i}"]`);
    await waitFor(() => document.querySelector('#mOut .alert'));
    await scrollTo('#mOut');
  }
});

await seg(39, 'Switch the AI off and Raju is back to English customs forms. That is why AI is the product.', async () => {
  await scrollTo('header');
  await click('#tAi');
  await page.waitForTimeout(500);
  await scrollTo('#noAi');
});

await until(REC);
const recLen = now();
await cdp.send('Page.stopScreencast');
await browser.close();

// ffmpeg concat list: each frame shown until the next one; frames before t0 collapse into the first.
const end = t0 + recLen * 1000;
const kept = frames.filter((f, i) => i + 1 === frames.length || frames[i + 1].t > t0);
if (!kept.length) throw new Error('No frames captured');
const list = kept.map((f, i) => {
  const from = Math.max(f.t, t0), to = i + 1 < kept.length ? kept[i + 1].t : end;
  return `file '${f.file}'\nduration ${Math.max(0.001, (to - from) / 1000).toFixed(3)}`;
});
await writeFile(OUT + 'frames.txt', list.join('\n') + `\nfile '${kept.at(-1).file}'\n`);
await writeFile(OUT + 'marks.json', JSON.stringify({recLen, caps}, null, 2));
console.log(`Recorded ${recLen.toFixed(1)} s. Next: npm run build-video`);
