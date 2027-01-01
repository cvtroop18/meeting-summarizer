function escapePdfText(value) {
  return String(value)
    .replace(/[^\x20-\x7e]/g, '?')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[\r\n]+/g, ' ');
}

function wrap(text, max = 88) {
  const words = String(text).split(/\s+/);
  const output = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > max && line) {
      output.push(line);
      line = word;
    } else {
      line = (line + ' ' + word).trim();
    }
  }
  if (line) output.push(line);
  return output.length ? output : [''];
}

function linesFor(data) {
  const lines = [{ text: 'Meeting Summary', bold: true }, { text: `Date: ${data.date || new Date().toISOString().slice(0, 10)}` }, { text: '' }];
  const summary = data.summary || {};
  const groups = [['Decisions', 'decisions'], ['Action items', 'actions'], ['Open questions', 'questions'], ['Key points', 'points']];
  for (const [title, key] of groups) {
    lines.push({ text: title, bold: true });
    const items = summary[key] || [];
    if (!items.length) lines.push({ text: '  None recorded.' });
    for (const item of items) {
      const detail = typeof item === 'string'
        ? item
        : `${item.possiblySuperseded ? '[Possibly superseded] ' : ''}${item.text}${item.owner ? ` - Owner: ${item.owner}` : ''}${item.date ? ` - Date: ${item.date}` : ''}`;
      for (const line of wrap('- ' + detail)) lines.push({ text: line });
    }
    lines.push({ text: '' });
  }
  lines.push({ text: 'Transcript', bold: true });
  for (const segment of data.segments || data.transcript || []) {
    const text = typeof segment === 'string' ? segment : segment.text || '';
    const stamp = typeof segment === 'object' && segment.time ? `[${segment.time}] ` : '';
    for (const line of wrap(stamp + text)) lines.push({ text: line });
  }
  if (!(data.segments || data.transcript || []).length) lines.push({ text: 'No transcript recorded.' });
  return lines;
}

export function createPdf(data = {}) {
  data = data && typeof data === 'object' ? data : {};
  const pages = [];
  let page = [];
  for (const line of linesFor(data)) {
    for (const wrapped of wrap(line.text, 88)) {
      if (page.length >= 48) {
        pages.push(page);
        page = [];
      }
      page.push({ text: wrapped, bold: line.bold });
    }
  }
  if (page.length || !pages.length) pages.push(page);

  const objects = [null];
  const add = value => (objects.push(value), objects.length - 1);
  const catalog = add('');
  const pagesId = add('');
  const font = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const boldFont = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
  const pageIds = [];
  for (const lines of pages) {
    const stream = `BT\n/F1 10 Tf\n50 790 Td\n14 TL\n${lines.map(line => `${line.bold ? '/F2 12 Tf' : '/F1 10 Tf'}\n(${escapePdfText(line.text)}) Tj\nT*`).join('\n')}\nET`;
    const content = add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    pageIds.push(add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 ${font} 0 R /F2 ${boldFont} 0 R >> >> /Contents ${content} 0 R >>`));
  }
  objects[catalog] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let index = 1; index < objects.length; index++) {
    offsets[index] = pdf.length;
    pdf += `${index} 0 obj\n${objects[index]}\nendobj\n`;
  }
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let index = 1; index < objects.length; index++) pdf += `${String(offsets[index]).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length} /Root ${catalog} 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new TextEncoder().encode(pdf);
}

export const generatePdf = createPdf;
