// make-precache.js - updates the file list inside sw.js, so the app is fully saved for offline use
// the first time it opens. Run after adding, removing or changing app files:  node tools/make-precache.js
// Use --check to only test whether sw.js is up to date.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..');
const walk = (dir, ext) => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(path.join(dir, e.name), ext) : ext.test(e.name) ? [path.join(dir, e.name).split(path.sep).join('/')] : []);
const files = ['./', 'index.html', 'manifest.webmanifest', ...walk('css', /\.css$/), ...walk('fonts', /\.woff2$/), ...walk('icons', /\.(png|svg)$/), ...walk('js', /\.js$/)].sort();
const hash = crypto.createHash('sha1');
for (const f of files) if (f !== './' && f !== 'js/build.js') hash.update(f).update(fs.readFileSync(path.join(root, f)));
const version = hash.digest('hex').slice(0, 10);
fs.writeFileSync(path.join(root, 'js/build.js'), `// build.js - made by tools/make-precache.js. Do not edit. The build number shown at the top of the app.\nexport const BUILD = '${version.slice(0, 7)}';\n`);
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const next = sw.replace(/\/\/ BEGIN FILES[\s\S]*?\/\/ END FILES/, `// BEGIN FILES (made by tools/make-precache.js)\nconst VERSION = '${version}';\nconst FILES = ${JSON.stringify(files, null, 1)};\n// END FILES`);
if (process.argv.includes('--check')) { if (next !== sw) { console.error('sw.js is out of date. Run: node tools/make-precache.js'); process.exit(1); } console.log('sw.js is up to date'); }
else { fs.writeFileSync(path.join(root, 'sw.js'), next); console.log(`sw.js updated: ${files.length} files, version ${version}`); }
