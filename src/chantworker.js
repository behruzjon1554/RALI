import { nameData, cheerData } from './chant.js';
onmessage = e => { const K = e.data, d = K[0] === '#' ? cheerData(+K[1]) : nameData(K.slice(0, -2), +K.slice(-1)); postMessage({ K, d }, [d.buffer]); };
