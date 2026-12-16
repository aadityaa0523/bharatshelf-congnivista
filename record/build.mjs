// Joins title card (5 s) + recording (46 s, captioned) + end card (9 s) into a 60-second MP4.
// Needs ffmpeg on PATH. Run from the repo root: npm run build-video
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { captions } from './srt.mjs';

const TITLE = 5, REC = 46, END = 9;

function ffmpeg(args) {
  const r = spawnSync('ffmpeg', args, {stdio: 'inherit'});
  if (r.error) { console.error('ffmpeg not found. Install it (Windows: winget install Gyan.FFmpeg) and re-run.'); process.exit(1); }
  if (r.status) process.exit(r.status);
}

const m = JSON.parse(readFileSync('out/marks.json', 'utf8'));
const f = Math.min(1, REC / m.recLen);
if (f < 0.85) console.warn(`The recording ran ${m.recLen.toFixed(1)} s; speeding it up ${(1 / f).toFixed(2)}x. Re-record if it looks rushed.`);
writeFileSync('out/captions.srt', captions(m.caps, m.recLen, f));
const len = m.recLen * f;

const style = 'FontName=Arial,FontSize=13,PrimaryColour=&H00FFFFFF,BorderStyle=3,BackColour=&H99000000,Outline=1,Shadow=0,MarginV=36';
ffmpeg([
  '-y',
  '-loop', '1', '-t', String(TITLE), '-i', 'out/title.png',
  '-ss', m.offset.toFixed(3), '-t', m.recLen.toFixed(3), '-i', 'out/raw.webm',
  '-loop', '1', '-t', String(END), '-i', 'out/end.png',
  '-f', 'lavfi', '-t', String(TITLE + len + END), '-i', 'anullsrc=r=48000:cl=stereo',
  '-filter_complex',
  `[0:v]scale=1920:1080,fps=30,format=yuv420p[a];` +
  `[1:v]setpts=(PTS-STARTPTS)*${f},scale=1920:1080,fps=30,subtitles=out/captions.srt:force_style='${style}',format=yuv420p[b];` +
  `[2:v]scale=1920:1080,fps=30,format=yuv420p[c];[a][b][c]concat=n=3:v=1:a=0[v]`,
  '-map', '[v]', '-map', '3:a', '-c:v', 'libx264', '-crf', '20', '-preset', 'medium',
  '-c:a', 'aac', '-shortest', '-movflags', '+faststart', 'out/bharatshelf-demo.mp4'
]);
ffmpeg(['-y', '-i', 'out/bharatshelf-demo.mp4', '-vf', 'scale=1280:720', '-c:v', 'libx264', '-crf', '26', '-preset', 'medium', '-c:a', 'aac', '-movflags', '+faststart', 'out/bharatshelf-demo-720p.mp4']);
console.log(`Done: out/bharatshelf-demo.mp4 (${(TITLE + len + END).toFixed(1)} s) and out/bharatshelf-demo-720p.mp4`);
