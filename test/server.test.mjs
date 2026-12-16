import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { inject, parseJson, SHIM } from '../server.js';
import { captions, srtTime } from '../record/srt.mjs';

test('shim is injected before the page script runs', async () => {
  const html = inject(await readFile(new URL('../public/index.html', import.meta.url), 'utf8'));
  const shim = html.indexOf(SHIM), pageScript = html.indexOf('const $ = id');
  assert.ok(shim > 0 && pageScript > shim);
});

test('parseJson accepts plain and fenced JSON', () => {
  assert.deepEqual(parseJson('{"id":"diya"}'), {id: 'diya'});
  assert.deepEqual(parseJson('```json\n{"id":null}\n```'), {id: null});
});

test('captions are timed and scaled', () => {
  assert.equal(srtTime(61.5), '00:01:01,500');
  const srt = captions([{start: 0, text: 'a'}, {start: 10, text: 'b'}], 20, 0.5);
  assert.match(srt, /1\n00:00:00,000 --> 00:00:04,950\na/);
  assert.match(srt, /2\n00:00:05,000 --> 00:00:09,950\nb/);
});
