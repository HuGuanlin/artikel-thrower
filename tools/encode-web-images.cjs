// node tools/encode-web-images.cjs [--lossless] [--model-only]
// Re-encode the original scene PNGs for web delivery, without changing the
// offline artwork. Requires a local installation of sharp with WebP support.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const sharp = require('sharp');
const source = path.join(root, 'assets/art');
const destination = path.join(root, 'build/web-optimized');
const names = [...Array.from({ length: 6 }, (_, index) => 'places-' + (index + 1)), 'bins-clean'];
const lossless = process.argv.includes('--lossless');
const pixels = buffer => sharp(buffer, { failOn: 'warning' }).ensureAlpha().raw()
  .toBuffer({ resolveWithObject: true });
const savings = (before, after) => ((1 - after / before) * 100).toFixed(1) + '%';

async function check(original, webp) {
  const info = await sharp(webp).metadata();
  assert.equal(info.format, 'webp');
  const decoded = await pixels(webp);
  for (const key of ['width', 'height', 'channels']) {
    assert.equal(decoded.info[key], original.info[key], key);
  }
  const a = original.data, b = decoded.data;
  assert.equal(a.length, b.length);
  // Compare decoded RGB under the original coverage. Transparent RGB is not
  // visible and may be discarded by libwebp, including in lossless mode.
  let samples = 0, rgbError = 0, yError = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i + 3] !== b[i + 3]) throw new Error('Alpha mismatch at pixel ' + i / 4);
    if (a[i + 3] === 0) continue;
    const r = a[i] - b[i], g = a[i+1] - b[i+1], blue = a[i+2] - b[i+2];
    rgbError += r*r + g*g + blue*blue;
    yError += (0.299*r + 0.587*g + 0.114*blue) ** 2;
    samples++;
  }
  assert(samples > 0, 'Empty image');
  if (lossless) assert.equal(rgbError, 0, 'Unexpected lossless RGB mismatch');
  const psnr = (count, error) => 10 * Math.log10(count * 255 ** 2 / error);
  return { rgb: psnr(3 * samples, rgbError), y: psnr(samples, yError) };
}

// Character 02 is a GLB 2.0 with one JSON and one BIN chunk. Keep buffer-view
// IDs and accessor indices intact and move each view to a 4-byte boundary.
function readModel(bytes) {
  const jsonSize = bytes.readUInt32LE(12);
  const binaryStart = 28 + jsonSize;
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
  assert.equal(bytes.readUInt32LE(4), 2);
  assert.equal(bytes.readUInt32LE(8), bytes.length);
  assert.equal(jsonSize % 4, 0);
  assert.equal(bytes.toString('ascii', 16, 20), 'JSON');
  assert.equal(bytes.readUInt32LE(binaryStart - 8), bytes.length - binaryStart);
  assert.equal(bytes.readUInt32LE(binaryStart - 4), 0x004e4942);
  const doc = JSON.parse(bytes.toString('utf8', 20, 20 + jsonSize));
  const bin = bytes.subarray(binaryStart);
  assert.deepEqual(doc.buffers, [{byteLength: bin.length}]);
  const views = doc.bufferViews.map(view => {
    const start = view.byteOffset || 0;
    assert.equal(view.buffer, 0);
    assert.equal(start % 4, 0);
    assert(start >= 0 && start + view.byteLength <= bin.length);
    return bin.subarray(start, start + view.byteLength);
  });
  return { doc, views };
}

function pad(length) {
  return (4 - (length % 4)) % 4;
}

function packModel(doc, views) {
  let length = 0;
  const blocks = [];
  views.forEach((v, i) => {
    doc.bufferViews[i].byteOffset = length;
    doc.bufferViews[i].byteLength = v.length;
    blocks.push(v, Buffer.alloc(pad(v.length)));
    length += v.length + pad(v.length);
  });
  doc.buffers[0].byteLength = length;
  const json = Buffer.from(JSON.stringify(doc));
  const size = json.length + pad(json.length);
  const header = Buffer.alloc(20);
  header.write('glTF');
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(28 + size + length, 8);
  header.writeUInt32LE(size, 12);
  header.write('JSON', 16);
  const bin = Buffer.alloc(8);
  bin.writeUInt32LE(length);
  bin.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([header, json, Buffer.alloc(pad(json.length), 0x20), bin, ...blocks]);
}

async function encodeModel() {
  const original = fs.readFileSync(path.join(root, 'assets/models/character02.glb'));
  const { doc, views } = readModel(original);
  const output = JSON.parse(JSON.stringify(doc));
  const blocks = views.slice();
  const ext = 'EXT_texture_webp';
  assert.deepEqual(doc.images.map(i => i.name), ['body', 'head']);
  assert.deepEqual(doc.textures.map(t => t.source), [0, 1]);
  // Both textures are lossless, including the original face and hair.
  for (const img of output.images) {
    assert.equal(img.mimeType, 'image/png');
    const index = img.bufferView;
    const png = views[index];
    blocks[index] = await sharp(png).webp({ lossless: true, effort: 6 }).toBuffer();
    img.mimeType = 'image/webp';
  }
  for (const t of output.textures) {
    t.extensions = { ...t.extensions, [ext]: {source: t.source} };
    delete t.source; // no uncompressed fallback image in this web-only copy
  }
  for (const k of ['extensionsUsed','extensionsRequired']) {
    output[k] = Array.from(new Set([...(doc[k] || []), ext]));
  }
  const bytes = packModel(output, blocks);
  const verify = readModel(bytes);
  assert.deepEqual(verify.doc, output);
  assert.equal(verify.views.length, views.length);
  verify.views.forEach((data, i) => assert(data.equals(blocks[i]), 'View mismatch: ' + i));
  for (const key of ['nodes','meshes','scenes','accessors','samplers','materials']) {
    // JSON serialization normalizes a negative zero in the original bounds.
    // The binary geometry was checked byte-for-byte above.
    assert.equal(JSON.stringify(verify.doc[key]), JSON.stringify(doc[key]), key);
  }
  for (const [i, img] of verify.doc.images.entries()) {
    assert.equal(verify.doc.textures[i].extensions[ext].source, i);
    const idx = img.bufferView;
    const compressed = verify.views[idx];
    const { rgb } = await check(await pixels(views[idx]), compressed);
    assert.equal(rgb, Infinity, img.name + ' texture mismatch');
    console.log(img.name, 'lossless RGB and alpha OK:', views[idx].length, '->', compressed.length);
  }
  const filename = path.join(destination, 'character02.glb');
  fs.writeFileSync(filename, bytes);
  assert(fs.readFileSync(filename).equals(bytes));
  console.log('character02.glb:', original.length, '->', bytes.length, 'bytes, saved',
    savings(original.length, bytes.length), verify.views.length, 'verified buffer views');
}

async function main() {
  if (process.argv.slice(2).some(a => !['--lossless', '--model-only'].includes(a))) {
    throw new Error('Usage: node tools/encode-web-images.cjs [--lossless] [--model-only]');
  }
  fs.mkdirSync(destination, { recursive: true });
  let before = 0, after = 0;
  console.log('sharp ' + sharp.versions.sharp + ', libwebp ' + sharp.versions.webp);
  await encodeModel();
  if (process.argv.includes('--model-only')) return;
  for (const name of names) {
    const png = fs.readFileSync(path.join(source, name + '.png'));
    const original = await pixels(png);
    const { width, height } = original.info;
    // The foreground bins retain slightly more edge detail than the atlases.
    const options = lossless ? { lossless: true, effort: 6 } : {
      quality: name === 'bins-clean' ? 94 : 90, alphaQuality: 100,
      smartSubsample: true, effort: 6
    };
    const webp = await sharp(png).webp(options).toBuffer();
    const { rgb, y } = await check(original, webp);
    if (y < 40) throw new Error(name + ' needs a higher quality setting');
    const filename = path.join(destination, name + '.webp');
    fs.writeFileSync(filename, webp);
    assert(fs.readFileSync(filename).equals(webp), 'Write mismatch: ' + filename);
    console.log(name, width + 'x' + height, png.length, '->', webp.length,
      'saved', savings(png.length, webp.length), 'PSNR RGB/Y',
      rgb.toFixed(2) + '/' + y.toFixed(2) + ' dB', 'alpha OK');
    before += png.length;
    after += webp.length;
  }
  console.log(names.length, 'files:', before, '->', after, 'bytes, saved', savings(before, after));
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
