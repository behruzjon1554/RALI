// Kompyuter raqib: yo'l chizig'i bo'ylab quvish (pure pursuit) + tezlik profili
export class Driver {
  constructor(car, skill = .9, lane = 0, seed = 1) { this.car = car; this.skill = skill; this.lane = lane; this.t = seed * 7; this.stuck = 0; this.o = {}; }
  update(dt, cars) {
    const c = this.car, T = c.track, s = c.surf.s, v = c.vf; this.t += dt; const look = 5 + Math.max(0, v) * .42; let lane = this.lane + Math.sin(this.t * .23 + this.lane) * .5;
    const kA = T.k[Math.min(T.n - 1, Math.floor((s + look + 6) / 2))]; lane += Math.max(-1.7, Math.min(1.7, kA * 42));   // burilish ichiga yaqinlashish
    if (cars) for (const o of cars) { if (o === c) continue; const ds = o.surf.s - s; if (ds > 0 && ds < 14 && Math.abs(o.surf.lat - c.surf.lat) < 1.9) lane += o.surf.lat > 0 ? -2.3 : 2.3; }
    lane = Math.max(-T.half + 1.2, Math.min(T.half - 1.2, lane)); const a = T.at(s + look, lane, this.o), R = c.R, dx = a.x - c.p[0], dz = a.z - c.p[2], fx = -R[2], fz = -R[8], rx = R[0], rz = R[6]; const lat = dx * rx + dz * rz, lon = dx * fx + dz * fz, ang = Math.atan2(lat, Math.max(lon, .5)), L = Math.hypot(lat, lon); const st = Math.atan2(2 * c.C.wb * Math.sin(ang), L); const lim = c.C.maxSteer / (1 + Math.max(0, v - 5) * .03); c.inSteer = Math.max(-1, Math.min(1, st / lim * 1.15));
    const i = Math.min(T.n - 1, Math.floor((s + 2 + v * .12) / 2)); const vt = T.v[i] * this.skill * (1 - Math.min(.35, Math.max(0, c.surf.d - T.half) * .12)); const e = vt - v; c.throttle = e > 0 ? Math.min(1, .25 + e * .5) : 0; c.brake = e < -1.2 ? Math.min(1, -e * .22) : 0; c.hand = 0;
    if (Math.abs(v) < 1.2 && c.throttle > .2) this.stuck += dt; else this.stuck = Math.max(0, this.stuck - dt * 2);
    return this.stuck > 2.5 || c.upside > 1.5 || c.surf.d > 24;      // tiklash kerakmi
  }
}
