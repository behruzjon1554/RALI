// files.json: ilova internetsiz ishlashi uchun kerakli fayllar ro'yxati. Har chiqarishdan oldin: node tools/files.mjs
import { execSync } from 'child_process'; import { createHash } from 'crypto'; import fs from 'fs';
const L = execSync('git ls-files -co --exclude-standard', { encoding: 'utf8' }).trim().split('\n').filter(f => fs.existsSync(f) && !/^(docs|tools|models)\/|\.md$|^\.|^(files|version|database\.rules)\.json$|^sw\.js$/.test(f)).sort();
const files = L.map(f => { const b = fs.readFileSync(f); return [f, b.length, createHash('sha256').update(b).digest('hex').slice(0, 16)]; });
fs.writeFileSync('files.json', JSON.stringify({ v: JSON.parse(fs.readFileSync('version.json')).v, size: files.reduce((s, f) => s + f[1], 0), files }));
console.log(files.length, 'ta fayl', (files.reduce((s, f) => s + f[1], 0) / 1e6).toFixed(1), 'MB');
