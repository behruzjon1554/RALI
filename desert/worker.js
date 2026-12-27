// Yer bo'laklarini alohida oqimda hisoblaydi: o'yin kadrlari qotmaydi
import { buildStage, tileData } from './stage.js';
let T = null;
onmessage = e => { const m = e.data; if (m.id) { T = buildStage(m.id); return; } const r = tileData(T, m.l, m.a, m.b), g = r.g; if (g) r.g = { y: g.y.slice(), n: g.n.slice(), ex: g.ex.slice() }; postMessage(r, [r.P.buffer, r.M.buffer, r.Sh.buffer]); };
