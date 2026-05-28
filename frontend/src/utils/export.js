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

// Filter out soft-deleted (filler) words
const activeWords = (words) => (words || []).filter(w => !w.deleted);

export const exportTxt = (paragraphs) =>
  paragraphs.map(p => `[${p.speaker}] [${formatTime(p.start)}]: ${activeWords(p.words).map(w => w.word).join(' ')}`).join('\n\n');

export const exportSrt = (paragraphs) =>
  paragraphs.map((p, i) =>
    `${i + 1}\n${toSrtTime(p.start)} --> ${toSrtTime(p.end)}\n[${p.speaker}] ${activeWords(p.words).map(w => w.word).join(' ')}`
  ).join('\n\n');

export const exportVtt = (paragraphs) =>
  'WEBVTT\n\n' + paragraphs.map(p =>
    `${toVttTime(p.start)} --> ${toVttTime(p.end)}\n<v ${p.speaker}>${activeWords(p.words).map(w => w.word).join(' ')}</v>`
  ).join('\n\n');

export const exportJson = (speakers, paragraphs) =>
  JSON.stringify({ speakers, paragraphs }, null, 2);

export const exportPdf = (paragraphs, filename = 'transcript') => {
  const content = paragraphs.map(p =>
    `<div style="margin-bottom:12px;font-family:system-ui,sans-serif;font-size:14px;line-height:1.6">
      <strong style="color:#7c3aed">[${p.speaker}]</strong>
      <span style="color:#71717a;font-size:12px;margin-left:8px">[${formatTime(p.start)}]</span>
      <br/>
      <span>${activeWords(p.words).map(w => w.word).join(' ')}</span>
    </div>`
  ).join('');

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${filename}</title>
  <style>
    body { padding: 24px; color: #09090b; font-family: system-ui, sans-serif; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <h2 style="margin-bottom:4px">${filename}</h2>
  <p style="color:#71717a;font-size:12px;margin-bottom:16px">${new Date().toLocaleDateString()}</p>
  ${content}
  <script>window.onload = function() { window.print(); window.onafterprint = function() { document.body.innerHTML = '<p style=\"font-family:system-ui;color:#71717a;padding:24px\">You can close this tab.</p>'; }; };<\/script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;width:0;height:0;border:0;visibility:hidden';
  document.body.appendChild(iframe);
  iframe.src = url;
  iframe.onload = () => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } catch {
      window.open(url, '_blank');
    }
    setTimeout(() => {
      document.body.removeChild(iframe);
      URL.revokeObjectURL(url);
    }, 60000);
  };
};

export const exportDocx = async (paragraphs, quotes = []) => {
  const { Document, Packer, Paragraph: DocxParagraph, TextRun, HeadingLevel, AlignmentType } = await import('docx');

  const quoteRanges = quotes.map(q => ({ start: q.startTime, end: q.endTime }));
  const isInQuote = (words) => {
    if (!words.length) return false;
    const wStart = words[0].start;
    const wEnd = words[words.length - 1].end;
    return quoteRanges.some(q => wStart >= q.start - 0.01 && wEnd <= q.end + 0.01);
  };

  const docParagraphs = [];

  for (const para of paragraphs) {
    const words = activeWords(para.words);
    const text = words.map(w => w.word).join(' ');
    const highlighted = isInQuote(words);

    docParagraphs.push(
      new DocxParagraph({
        children: [
          new TextRun({ text: `${para.speaker}`, bold: true, color: '7c3aed', size: 22 }),
          new TextRun({ text: `  ${formatTime(para.start)}`, color: '71717a', italics: true, size: 18 }),
        ],
        spacing: { before: 240, after: 60 },
      }),
      new DocxParagraph({
        children: [
          new TextRun({
            text,
            size: 22,
            highlight: highlighted ? 'yellow' : undefined,
          }),
        ],
        spacing: { after: 120 },
        ...(para.annotation?.text ? {} : {}),
      }),
    );

    if (para.annotation?.text) {
      docParagraphs.push(
        new DocxParagraph({
          children: [
            new TextRun({ text: `[NOTE: ${para.annotation.text}]`, color: '888888', italics: true, size: 18 }),
          ],
          spacing: { after: 60 },
        }),
      );
    }
  }

  const doc = new Document({
    sections: [{ children: docParagraphs }],
  });

  const blob = await Packer.toBlob(doc);
  return blob;
};
