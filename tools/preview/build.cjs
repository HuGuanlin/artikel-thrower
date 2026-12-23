// From the package root, run node tools/preview/build.cjs after npm install.
const fs = require('node:fs');
const path = require('node:path');
const {buildSync} = require('esbuild');
const fonts = require('../../src/fonts.cjs');
const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const asset = file => fs.readFileSync(path.join(root, 'assets', file), 'base64');
const bundle = buildSync({
  absWorkingDir:root, entryPoints:['tools/preview/main.js'], platform:'browser',
  banner:{js:require('../../src/license.cjs')({three:true})},
  target:['chrome99','safari15.4','firefox101'], format:'iife', charset:'utf8',
  bundle:true, write:false, minify:true, legalComments:'inline',
}).outputFiles[0].text;
const parts = {
  LICENSE:fs.readFileSync(path.join(root, 'node_modules/three/LICENSE'), 'utf8'),
  STYLE:fonts()+read('style.css'),
  APP:bundle.replace(/<\/script/gi,'<\\/script'),
  BACKGROUND:asset('art/bins-clean.png'),
  HAND:asset('models/preview-hand.glb'),
  SECOND:asset('models/character02.glb'),
};
const page = read('index.html').replace(/@@([A-Z]+)@@/g, (_, key) => {
  if (!parts[key]) throw Error('Missing asset ' + key);
  return parts[key];
});
fs.mkdirSync(path.join(root, 'build'), {recursive:true});
fs.writeFileSync(path.join(root, 'build/preview.html'), page);
console.log('build/preview.html', Buffer.byteLength(page), 'bytes');
