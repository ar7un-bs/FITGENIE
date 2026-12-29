// Run after expo export. Publish only the files named by the Metro export.
const fs = require('node:fs');
const path = require('node:path');
const {createHash, randomUUID} = require('node:crypto');
const config = require('../app.config.js')({config: require('../app.json').expo});
const dist = path.resolve(__dirname, '../dist');
const android = require('../dist/metadata.json').fileMetadata.android;
const out = path.join(dist, 'update');
fs.mkdirSync(out, {recursive: true});

const mime = {png:'image/png', jpg:'image/jpeg', jpeg:'image/jpeg', webp:'image/webp',
  ttf:'font/ttf', otf:'font/otf', gif:'image/gif', svg:'image/svg+xml', mp4:'video/mp4'};
function asset(file, ext, bundle = false) {
  if (!/^[a-zA-Z0-9]+$/.test(ext)) throw Error('Invalid extension: ' + ext);
  const source = path.resolve(dist, file);
  if (!source.startsWith(dist + path.sep)) throw Error('Invalid export path');
  const bytes = fs.readFileSync(source);
  const sha = createHash('sha256').update(bytes).digest();
  const key = bundle ? sha.toString('hex') : path.basename(file);
  if (!/^[a-zA-Z0-9_-]+$/.test(key)) throw Error('Invalid asset key');
  const name = sha.toString('hex') + '.' + ext;
  fs.writeFileSync(path.join(out, name), bytes);
  return {key, hash:sha.toString('base64url'), fileExtension:'.'+ext,
    contentType: bundle ? 'application/javascript' : (mime[ext] || 'application/octet-stream'),
    url:name};
}

const manifest = {
  id:randomUUID(), createdAt:new Date().toISOString(), runtimeVersion:config.runtimeVersion,
  launchAsset:asset(android.bundle, 'hbc', true),
  assets:android.assets.map(a => asset(a.path, a.ext)),
  metadata:{commit:process.env.RENDER_GIT_COMMIT || 'local'},
  extra:{scopeKey:config.android.package, expoClient:{
    name:config.name, version:config.version, slug:config.slug, runtimeVersion:config.runtimeVersion
  }}
};
fs.writeFileSync(path.join(out,'manifest.json'), JSON.stringify(manifest));
console.log('Android update', manifest.runtimeVersion, manifest.metadata.commit, manifest.assets.length, 'assets');
