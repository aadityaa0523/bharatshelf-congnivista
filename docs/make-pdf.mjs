// Renders docs/one-page-submission.md to an A4 PDF for the devSemble upload: npm run pdf
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const md = await readFile(new URL('./one-page-submission.md', import.meta.url), 'utf8');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const body = md.trim().split(/\n\s*\n/).map(b => {
  const t = esc(b.trim()).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  return t.startsWith('# ') ? `<h1>${t.slice(2)}</h1>` : `<p>${t}</p>`;
}).join('\n');

const html = `<!DOCTYPE html><meta charset="utf-8"><style>
@page{size:A4;margin:14mm 16mm}
body{font:10.2pt/1.38 Arial,Helvetica,sans-serif;color:#14181f}
h1{font-size:17pt;line-height:1.15;color:#1d3fbf;margin:0 0 4pt}
h1+p{color:#9a6a00;font-weight:600;margin:0 0 8pt}
p{margin:0 0 6.5pt;text-align:justify}
b{color:#1d3fbf}
</style>${body}`;

const out = fileURLToPath(new URL('./BharatShelf-OnePage-CONGNIVISTA.pdf', import.meta.url));
const browser = await chromium.launch({channel: process.env.PW_CHANNEL}); // PW_CHANNEL=msedge uses installed Edge
const page = await browser.newPage();
await page.setContent(html);
await page.pdf({path: out, format: 'A4', printBackground: true});
await browser.close();
console.log('Wrote', out);
