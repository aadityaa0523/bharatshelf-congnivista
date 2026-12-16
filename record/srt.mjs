export const srtTime = s => {
  const ms = Math.max(0, Math.round(s * 1000));
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};

// Caption times follow the recording; if the AI was slow, the recording is sped up by f and captions with it.
export const captions = (caps, recLen, f = 1) => caps.map((c, i) => {
  const end = (i + 1 < caps.length ? caps[i + 1].start : recLen) * f - 0.05;
  return `${i + 1}\n${srtTime(c.start * f)} --> ${srtTime(end)}\n${c.text}\n`;
}).join('\n');
