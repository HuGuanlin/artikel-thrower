// Keep the notices attached when a script or the standalone HTML leaves the repo.
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8').trim();

module.exports = function licenseBanner({three = false} = {}) {
  const notices = [
    'Artikel thrower — original code only. Assets and vocabulary are licensed separately.',
    'https://github.com/HuGuanlin/artikel-thrower/blob/main/THIRD_PARTY_NOTICES.md',
    read('LICENSE')
  ];
  if (three) notices.push('Three.js and GLTFLoader', read('node_modules/three/LICENSE'));
  return '/*!\n' + notices.join('\n\n') + '\n*/';
};
