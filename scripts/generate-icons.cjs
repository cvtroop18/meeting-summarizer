const fs = require('node:fs');
const zlib = require('node:zlib');

function crc32(data) {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const name = Buffer.from(type);
  const length = Buffer.alloc(4); length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4); checksum.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([length, name, data, checksum]);
}

function icon(size) {
  const stride = size * 4 + 1;
  const pixels = Buffer.alloc(stride * size);
  for (let y = 0; y < size; y++) {
    const row = y * stride;
    pixels[row] = 0;
    for (let x = 0; x < size; x++) {
      const inset = size * 0.19;
      const cx = size / 2, cy = size / 2;
      const dx = Math.abs(x - cx), dy = Math.abs(y - cy);
      const isPaper = dx < size * 0.30 && dy < size * 0.30 &&
        ((dy < size * 0.065) || (dx < size * 0.065) ||
         (Math.abs(dx - dy) < size * 0.055 && x > cx && y > cy));
      const i = row + 1 + x * 4;
      pixels[i] = isPaper ? 245 : 35;
      pixels[i + 1] = isPaper ? 244 : 107;
      pixels[i + 2] = isPaper ? 239 : 75;
      pixels[i + 3] = 255;
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0); header.writeUInt32BE(size, 4);
  header[8] = 8; header[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header), chunk('IDAT', zlib.deflateSync(pixels)), chunk('IEND', Buffer.alloc(0))
  ]);
}

for (const size of [192, 512]) fs.writeFileSync(`icon-${size}.png`, icon(size));
