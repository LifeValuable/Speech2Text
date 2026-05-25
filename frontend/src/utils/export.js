export const toSrtTime = (s) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  const ms = Math.round((s % 1) * 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
};

export const toVttTime = (s) => toSrtTime(s).replace(',', '.');

export const formatTime = (sec) => {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
};

export const exportTxt = (paragraphs) =>
  paragraphs.map(p => `[${p.speaker}] [${formatTime(p.start)}]: ${p.words.map(w => w.word).join(' ')}`).join('\n\n');

export const exportSrt = (paragraphs) =>
  paragraphs.map((p, i) =>
    `${i + 1}\n${toSrtTime(p.start)} --> ${toSrtTime(p.end)}\n[${p.speaker}] ${p.words.map(w => w.word).join(' ')}`
  ).join('\n\n');

export const exportVtt = (paragraphs) =>
  'WEBVTT\n\n' + paragraphs.map(p =>
    `${toVttTime(p.start)} --> ${toVttTime(p.end)}\n<v ${p.speaker}>${p.words.map(w => w.word).join(' ')}</v>`
  ).join('\n\n');

export const exportJson = (speakers, paragraphs) =>
  JSON.stringify({ speakers, paragraphs }, null, 2);

export const exportPdf = (paragraphs, filename = 'transcript') => {
  const content = paragraphs.map(p =>
    `<div style="margin-bottom:12px;font-family:system-ui,sans-serif;font-size:14px;line-height:1.6">
      <strong style="color:#7c3aed">[${p.speaker}]</strong>
      <span style="color:#71717a;font-size:12px;margin-left:8px">[${formatTime(p.start)}]</span>
      <br/>
      <span>${p.words.map(w => w.word).join(' ')}</span>
    </div>`
  ).join('');

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${filename}</title>
  <style>
    body { padding: 24px; color: #09090b; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <h2 style="font-family:system-ui,sans-serif;margin-bottom:4px">${filename}</h2>
  <p style="font-family:system-ui,sans-serif;color:#71717a;font-size:12px;margin-bottom:16px">${new Date().toLocaleDateString()}</p>
  ${content}
</body>
</html>`;

  const w = window.open('', '_blank');
  w.document.write(html);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 500);
};