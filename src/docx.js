const encoder = new TextEncoder();

function xml(value) {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function paragraph(text, { bold = false, size, bullet = false } = {}) {
  const props = `${bold ? '<w:b/>' : ''}${size ? `<w:sz w:val="${size}"/><w:szCs w:val="${size}"/>` : ''}`;
  const value = bullet ? `• ${text}` : text;
  return `<w:p><w:pPr>${bold ? '<w:keepNext/>' : ''}</w:pPr><w:r>${props ? `<w:rPr>${props}</w:rPr>` : ''}<w:t xml:space="preserve">${xml(value)}</w:t></w:r></w:p>`;
}

function content(data) {
  const paragraphs = [paragraph('Meeting Summary', { bold: true, size: 36 }), paragraph(`Date: ${data.date || new Date().toISOString().slice(0, 10)}`)];
  const summary = data.summary || {};
  for (const [title, key] of [['Decisions', 'decisions'], ['Action items', 'actions'], ['Open questions', 'questions'], ['Key points', 'points']]) {
    paragraphs.push(paragraph(title, { bold: true, size: 26 }));
    const items = Array.isArray(summary[key]) ? summary[key] : [];
    if (!items.length) paragraphs.push(paragraph('None recorded.'));
    for (const item of items) {
      const detail = typeof item === 'string' ? item : `${item?.possiblySuperseded ? '[Possibly superseded] ' : ''}${item?.text || ''}${item?.owner ? ` - Owner: ${item.owner}` : ''}${item?.date ? ` - Date: ${item.date}` : ''}`;
      paragraphs.push(paragraph(detail, { bullet: true }));
    }
  }
  paragraphs.push(paragraph('Transcript', { bold: true, size: 26 }));
  const segments = data.segments || data.transcript || [];
  if (!segments.length) paragraphs.push(paragraph('No transcript recorded.'));
  for (const segment of segments) {
    const text = typeof segment === 'string' ? segment : segment?.text || '';
    const stamp = typeof segment === 'object' && segment?.time ? `[${segment.time}] ` : '';
    paragraphs.push(paragraph(stamp + text));
  }
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragraphs.join('')}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr></w:body></w:document>`;
}

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function u16(value) { return [value & 0xff, (value >>> 8) & 0xff]; }
function u32(value) { return [value & 0xff, (value >>> 8) & 0xff, (value >>> 16) & 0xff, (value >>> 24) & 0xff]; }

function zip(files) {
  const local = [], central = [];
  let offset = 0;
  for (const [name, value] of files) {
    const filename = encoder.encode(name), bytes = encoder.encode(value), crc = crc32(bytes);
    const header = [...u32(0x04034b50), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(crc), ...u32(bytes.length), ...u32(bytes.length), ...u16(filename.length), ...u16(0)];
    local.push(new Uint8Array([...header, ...filename, ...bytes]));
    const record = [...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(crc), ...u32(bytes.length), ...u32(bytes.length), ...u16(filename.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset), ...filename];
    central.push(new Uint8Array(record));
    offset += header.length + filename.length + bytes.length;
  }
  const centralSize = central.reduce((sum, part) => sum + part.length, 0);
  const end = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(centralSize), ...u32(offset), ...u16(0)]);
  const output = new Uint8Array(offset + centralSize + end.length);
  let cursor = 0;
  for (const part of [...local, ...central, end]) { output.set(part, cursor); cursor += part.length; }
  return output;
}

export function createDocx(data = {}) {
  data = data && typeof data === 'object' ? data : {};
  return zip([
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
    ['word/document.xml', content(data)],
  ]);
}
