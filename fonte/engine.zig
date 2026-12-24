const m = @import("std").math;
const V = @Vector(3, f32);
var T: [2600000]f32 = undefined;
var n: usize = 0;
var lo: [300000]V = undefined;
var hi: [300000]V = undefined;
var E: [64]f32 = @splat(0); // x,y,z,yaw,hp,kills,respawn,face
var G: [8]f32 = @splat(0); // phase,timer,ammo,reload,shot
var S: [24]f32 = undefined;
const FY: f32 = 0.0;
const K: f32 = 0.5; // tamanho do jogador em relação ao mapa
var mag: f32 = 15;
var fcool: f32 = 0.22;
var fdmg: f32 = 34;
var frec: f32 = 1.5;
export fn weapon(a: f32, b: f32, c: f32, d: f32) void { mag = a; fcool = b; fdmg = c; frec = d; G[2] = a; G[3] = 0; }
var away: [8]f32 = @splat(0);
var vel: [2]f32 = .{0,0};
var vy: [8]f32 = @splat(0);
var fallen: u32 = 0;
export fn down(mask: u32) void { fallen = mask; }
var mun: [8]u8 = @splat(15);
var alert: [8]f32 = @splat(0);
var lasthp: [8]f32 = @splat(100);
var npc: u32 = 0; // bit i: a entidade i é um NPC simulado neste aparelho (só o host)
export fn sim(mask: u32) void { npc = mask; }
var H: [17]f32 = @splat(0); // tiros de NPC no quadro: total, depois pares (atirou, levou)
export fn npcHits() [*]f32 { return &H; }
export fn place(s: u32) void { spawn(0, s % 8); }
var cool: [8]f32 = @splat(0);
var seed: u32 = 7;
export fn tris() [*]f32 { return &T; }
export fn ents() [*]f32 { return &E; }
export fn game() [*]f32 { return &G; }
fn rnd() f32 { seed ^= seed << 13; seed ^= seed >> 17; seed ^= seed << 5; return @as(f32, @floatFromInt(seed % 10000)) / 10000.0; }
fn dot(a: V, b: V) f32 { return @reduce(.Add, a * b); }
fn cross(a: V, b: V) V { return .{ a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0] }; }
fn vert(i: usize) V { return .{ T[i], T[i+1], T[i+2] }; }
const BN = 40;
var bstart: [BN*BN+1]u32 = undefined;
var blist: [2400000]u32 = undefined;
var stamp: [300000]u32 = @splat(0);
var mark: u32 = 0;
fn bk(v: f32) usize { return @intFromFloat(m.clamp((v + 80) / 4, 0, BN - 1)); }
fn build() void {
  var count: [BN*BN]u32 = @splat(0);
  for (0..n/9) |t| for (bk(lo[t][2])..bk(hi[t][2])+1) |z| for (bk(lo[t][0])..bk(hi[t][0])+1) |x| { count[z*BN+x] += 1; };
  bstart[0] = 0; for (0..BN*BN) |c| { bstart[c+1] = @min(@as(u32, blist.len), bstart[c] + count[c]); count[c] = 0; }
  for (0..n/9) |t| for (bk(lo[t][2])..bk(hi[t][2])+1) |z| for (bk(lo[t][0])..bk(hi[t][0])+1) |x| {
    const c = z*BN+x; const at = bstart[c] + count[c]; if (at < bstart[c+1]) blist[at] = @intCast(t); count[c] += 1; };
}
fn ray(o: V, d: V, max: f32) f32 {
  var best = max; mark +%= 1;
  const end = o + d * @as(V, @splat(max)); const mn = @min(o, end); const mx = @max(o, end);
  for (bk(mn[2])..bk(mx[2])+1) |gz| for (bk(mn[0])..bk(mx[0])+1) |gx| {
    // pula células que o raio não atravessa (as da borda guardam o que está fora do mapa)
    if (gx > 0 and gz > 0 and gx < BN-1 and gz < BN-1) {
      const x0 = @as(f32, @floatFromInt(gx)) * 4 - 80; const z0 = @as(f32, @floatFromInt(gz)) * 4 - 80;
      const s0 = d[2]*(x0-o[0]) - d[0]*(z0-o[2]); const s1 = d[2]*(x0+4-o[0]) - d[0]*(z0-o[2]);
      const s2 = d[2]*(x0-o[0]) - d[0]*(z0+4-o[2]); const s3 = d[2]*(x0+4-o[0]) - d[0]*(z0+4-o[2]);
      if (@min(@min(s0,s1),@min(s2,s3)) > 0.001 or @max(@max(s0,s1),@max(s2,s3)) < -0.001) continue;
    }
    const c = gz*BN+gx;
    for (blist[bstart[c]..bstart[c+1]]) |t| {
      if (stamp[t] == mark) continue; stamp[t] = mark;
      if (@reduce(.Or, lo[t] > mx) or @reduce(.Or, hi[t] < mn)) continue;
      const i = t * 9; const a = vert(i); const e1 = vert(i+3) - a; const e2 = vert(i+6) - a;
      const p = cross(d, e2); const det = dot(e1, p); if (@abs(det) < 1e-7) continue;
      const s = o - a; const u = dot(s, p) / det; if (u < 0 or u > 1) continue;
      const q = cross(s, e1); const v = dot(d, q) / det; if (v < 0 or u + v > 1) continue;
      const k = dot(e2, q) / det; if (k > 0.01 and k < best) best = k;
    }
  };
  return best;
}
const C = 0.5;
const GW = 192;
const HALF: f32 = GW / 2;
const NC = GW * GW;
var walk: [NC]bool = undefined;
var link: [NC]u8 = undefined; // bits: +x,-x,+z,-z
var comp: [NC]u16 = undefined;
var dist: [NC]u16 = undefined;
var queue: [NC]u32 = undefined;
var goal: [8]usize = @splat(0);
var trail: [8][NC]u16 = undefined;
var think: [8]f32 = @splat(0);
var look: [8]f32 = @splat(0);
var saw: [8]bool = @splat(false);
fn cx(i: usize) f32 { return (@as(f32, @floatFromInt(i % GW)) - HALF + 0.5) * C; }
fn cz(i: usize) f32 { return (@as(f32, @floatFromInt(i / GW)) - HALF + 0.5) * C; }
fn cell(x: f32, z: f32) usize {
  const a = m.clamp(x / C + HALF, 1, GW - 2); const b = m.clamp(z / C + HALF, 1, GW - 2);
  return @as(usize, @intFromFloat(b)) * GW + @as(usize, @intFromFloat(a));
}
fn nb(i: usize, d: usize) usize { return switch (d) { 0 => i + 1, 1 => i - 1, 2 => i + GW, else => i - GW }; }
fn bfs(from: usize) usize {
  @memset(&dist, 65535); dist[from] = 0; queue[0] = @intCast(from); var h: usize = 0; var t: usize = 1;
  while (h < t) : (h += 1) { const i = queue[h]; for (0..4) |d| { if (link[i] & (@as(u8,1) << @intCast(d)) == 0) continue; const j = nb(i,d); if (dist[j] != 65535) continue; dist[j] = dist[i] + 1; queue[t] = @intCast(j); t += 1; } }
  return t;
}
fn open_(i: usize) bool { if (link[i] != 15) return false; for (0..4) |d| if (link[nb(i,d)] != 15) return false; return true; }
export fn load(count: usize) void {
  n = count; var w: usize = 0;
  while (w < n) : (w += 9) { lo[w/9] = @min(vert(w), @min(vert(w+3), vert(w+6))); hi[w/9] = @max(vert(w), @max(vert(w+3), vert(w+6))); }
  build();
  for (0..NC) |i| {
    const x = i % GW; const y = i / GW;
    walk[i] = x > 0 and x < GW-1 and y > 0 and y < GW-1 and @abs(0.6 - ray(.{cx(i),FY+0.6,cz(i)}, .{0,-1,0}, 2) ) < 0.22;
    link[i] = 0; comp[i] = 0;
  }
  for (GW..NC-GW) |i| { if (!walk[i] and ((walk[i-1] and walk[i+1]) or (walk[i-GW] and walk[i+GW]))) walk[i] = true; }
  for (0..NC) |i| { if (!walk[i]) continue; for ([2]usize{0,2}) |d| {
    const j = nb(i,d); if (!walk[j]) continue;
    const dir: V = if (d == 0) .{1,0,0} else .{0,0,1};
    if (ray(.{cx(i),FY+0.55*K,cz(i)}, dir, C) >= C and ray(.{cx(i),FY+1.3*K,cz(i)}, dir, C) >= C) { link[i] |= @as(u8,1) << @intCast(d); link[j] |= @as(u8,1) << @intCast(d+1); }
  } }
  var big: usize = 0; var root: usize = 0;
  for (0..NC) |i| { if (!walk[i] or comp[i] != 0) continue; const t = bfs(i); for (queue[0..t]) |q| comp[q] = 1; if (t > big) { big = t; root = i; } }
  _ = bfs(root);
  for (0..NC) |i| comp[i] = if (dist[i] != 65535) 1 else 0;
  for (0..8) |k| {
    var best: f32 = -1;
    for (0..NC) |i| {
      if (comp[i] == 0 or !open_(i) or @abs(cx(i)) > 38 or @abs(cz(i)) > 38) continue;
      var d: f32 = 1e9;
      for (0..k) |j| { const x = cx(i) - S[j*3]; const z = cz(i) - S[j*3+2]; d = @min(d, x*x + z*z); }
      if (d > best) { best = d; S[k*3] = cx(i); S[k*3+1] = FY; S[k*3+2] = cz(i); }
    }
  }
}
fn spawn(i: usize, s: usize) void {
  const e = E[i*8..][0..8]; e[0] = S[s*3]; e[1] = S[s*3+1]; e[2] = S[s*3+2];
  safe[i] = .{e[0],e[1],e[2]}; e[3] = m.atan2(e[0], e[2]); e[4] = 100; mun[i] = 15; e[6] = 0; e[7] = 0; vy[i] = 0;
}
export fn start() void {
  goal = @splat(0); think = @splat(0); for (&trail) |*t| @memset(t, 0);
  for (0..8) |i| spawn(i, i);
  G = .{1,3,mag,0,0,0,0,0};
}
fn pos(i: usize, h: f32) V { return .{ E[i*8], E[i*8+1] + h, E[i*8+2] }; }
fn free(i: usize, dir: V, len: f32) bool {
  const w: f32 = 0.14;
  const side: V = .{ -dir[2]*w*K, 0, dir[0]*w*K };
  for ([3]f32{-1,0,1}) |o| for ([2]f32{0.72*K,1.45*K}) |h| { if (ray(pos(i,h) + side * @as(V, @splat(o)), dir, len) < len) return false; };
  return true;
}
var safe: [8]V = undefined;
fn under(i: usize, r: f32, tol: f32) u32 {
  var c: u32 = 0;
  for ([4][2]f32{.{1,0},.{-1,0},.{0,1},.{0,-1}}) |d| {
    const o = pos(i,0.7*K) + V{d[0]*r, 0, d[1]*r};
    if (@abs(ray(o, .{0,-1,0}, 3) - 0.7*K) < tol) c += 1;
  }
  return c;
}
fn rescue(i: usize, dt: f32) void {
  const e = E[i*8..][0..8];
  if (comp[cell(e[0], e[2])] == 0) away[i] += dt else away[i] = 0;
  for (0..8) |k| { const a = @as(f32, @floatFromInt(k)) * m.pi / 4.0; const d: V = .{@cos(a),0,@sin(a)}; const r: f32 = 0.2*K; const t = ray(pos(i,1.0*K), d, r);
    if (t < r) { e[0] -= d[0]*(r-t); e[2] -= d[2]*(r-t); } }
  if (e[1] < FY - 3 or (i != 0 and (e[1] > FY + 1.3 or away[i] > 0.6))) { e[0] = safe[i][0]; e[1] = safe[i][1]; e[2] = safe[i][2]; vy[i] = 0; away[i] = 0; if (i == 0) vel = .{0,0}; }
  else if (vy[i] == 0 and away[i] == 0 and e[1] < FY + 0.8 and under(i, 0.5*K, 0.45*K) == 4) safe[i] = .{e[0],e[1],e[2]};
}
fn reach(i: usize) f32 { _ = i; return 0.2*K; }
fn move(i: usize, dx: f32, dz: f32, jump: bool, dt: f32) void {
  const e = E[i*8..][0..8];
  if (dx != 0 and free(i, .{m.sign(dx),0,0}, @abs(dx) + reach(i)) and (i == 0 or comp[cell(e[0]+dx, e[2])] != 0)) e[0] += dx;
  if (dz != 0 and free(i, .{0,0,m.sign(dz)}, @abs(dz) + reach(i)) and (i == 0 or comp[cell(e[0], e[2]+dz)] != 0)) e[2] += dz;
  const h = ray(pos(i,0.7*K), .{0,-1,0}, 40);
  var ground = e[1] + 0.7*K - h;
  if (h >= 40) ground = if (under(i, 0.6*K, 0.6*K) > 0) e[1] else -100;
  const on = vy[i] == 0;
  if (jump and on) vy[i] = if (i == 0) 4.0 else 3.6;
  vy[i] -= 15 * dt; e[1] += vy[i] * dt;
  if (e[1] <= ground or (on and !jump and e[1] - ground < 0.6*K)) { e[1] = ground; vy[i] = 0; }
  rescue(i, dt);
}
export fn step(dt: f32, fwd: f32, side: f32, yaw: f32, pitch: f32, fire: u32, jump: u32, rel: u32) void {
  G[4] = 0; G[5] = 0; H[0] = 0; E[3] = yaw;
  if (G[0] == 1) { G[1] -= dt; if (G[1] <= 0) { G[0] = 2; G[1] = 300; } return; }
  if (G[0] != 2) return;
  G[1] -= dt; if (G[1] <= 0) { G[0] = 3; return; }
  for (0..8) |i| {
    if (i > 0 and (npc >> @intCast(i)) & 1 == 0) continue;
    const e = E[i*8..][0..8]; cool[i] -= dt; e[7] = @max(0, e[7] - dt);
    if (e[4] <= 0) { e[6] -= dt; if (e[6] <= 0) { spawn(i, (i + @as(usize, @intFromFloat(rnd()*8))) % 8); if (i == 0) G[2] = mag; } continue; }
    if (i == 0) {
      const s = @sin(yaw); const c = @cos(yaw); const l = @max(1, @sqrt(fwd*fwd+side*side)); const sp: f32 = (if (rel & 2 != 0) @as(f32,4.3) else 1.7) / l; const k = @min(1, dt * @as(f32, if (vy[0] != 0) 2.5 else if (fwd != 0 or side != 0) 9 else 7));
      vel[0] += ((-s*fwd + c*side)*sp - vel[0]) * k; vel[1] += ((-c*fwd - s*side)*sp - vel[1]) * k;
      move(0, vel[0]*dt, vel[1]*dt, jump != 0, dt);
      if (G[3] > 0) { G[3] -= dt; if (G[3] <= 0) G[2] = mag; }
      else if (G[2] <= 0 or (rel & 1 != 0 and G[2] < mag)) { G[3] = frec; }
      else if (fire != 0 and cool[0] <= 0) {
        cool[0] = fcool; G[2] -= 1; G[4] = 1;
        const o = pos(0,1.6*K); const d: V = .{ -s*@cos(pitch), @sin(pitch), -c*@cos(pitch) };
        var best = ray(o, d, 100); var hit: usize = 0;
        for (1..8) |j| { if (E[j*8+4] <= 0) continue; for ([3]f32{0.45*K,0.95*K,1.5*K}) |h| { const v = pos(j,h) - o; const t = dot(v,d); const off = v - d * @as(V, @splat(t)); if (t > 0 and t < best and dot(off,off) < 0.03) { best = t; hit = j; } } }
        if (hit != 0) G[5] = @floatFromInt(hit);
      }
      continue;
    }
    if ((fallen >> @intCast(i)) & 1 != 0) { cool[i] = @max(cool[i], 0.8); e[7] = 0; continue; }
    var near: usize = i; var nd: f32 = 1e9;
    for (0..8) |j| { if (j == i or E[j*8+4] <= 0) continue; const v = pos(j,0) - pos(i,0); const d = dot(v,v); if (d < nd) { nd = d; near = j; } }
    var see = false; var gap: f32 = 0;
    alert[i] -= dt; if (e[4] < lasthp[i]) alert[i] = 2.5; lasthp[i] = e[4];
    if (near != i) {
      const v = pos(near,1.6*K) - pos(i,1.6*K); gap = @sqrt(dot(v,v));
      // ouve tiro perto; fora isso só enxerga o que está no campo de visão
      if (gap < 15 and (E[near*8+7] > 0.45 or (near == 0 and G[4] == 1))) alert[i] = 2;
      const hl = @max(0.001, @sqrt(v[0]*v[0] + v[2]*v[2]));
      const cone = (-@sin(e[3])*v[0] - @cos(e[3])*v[2]) / hl > 0.6;
      look[i] -= dt; if (look[i] <= 0) { look[i] = 0.1; saw[i] = gap > 0.1 and gap < 30 and (cone or alert[i] > 0 or gap < 1.5) and ray(pos(i,1.6*K), v / @as(V, @splat(gap)), gap) >= gap; }
      see = saw[i] and gap < 30;
      if (see) e[3] = m.atan2(-v[0], -v[2]);
    }
    if (!see or gap > 7) {
      var at = cell(e[0], e[2]);
      if (near != i) {
        const to = cell(E[near*8], E[near*8+2]); think[i] -= dt; if (think[i] <= 0 and goal[i] != to) { goal[i] = to; think[i] = 0.5 + rnd()*0.2; _ = bfs(to); trail[i] = dist; }
        for (0..4) |d| { if (link[at] & (@as(u8,1) << @intCast(d)) != 0 and trail[i][nb(at,d)] < trail[i][at]) { at = nb(at,d); break; } }
      }
      const dx = cx(at) - e[0]; const dz = cz(at) - e[2]; const l = @sqrt(dx*dx+dz*dz);
      if (l > 0.05) { if (!see) e[3] = m.atan2(-dx,-dz); const sp: f32 = if (gap > 12) 3.2 else 1.7; // mesmas do jogador: andar e correr
      move(i, dx/l*sp*dt, dz/l*sp*dt, false, dt); }
    } else move(i,0,0, rnd() < 0.006, dt); // em combate, às vezes pula
    if (see and cool[i] <= 0) {
      cool[i] = 0.35 + rnd()*0.35; e[7] = 0.5; mun[i] -= 1; if (mun[i] == 0) { mun[i] = 15; cool[i] = 1.5; } // pente e recarga da pistola // e[7] > .45: está atirando
      if (rnd() < 0.4 - @min(gap, 30) * 0.01) { const at = @as(usize, @intFromFloat(H[0])); H[1+at*2] = @floatFromInt(i); H[2+at*2] = @floatFromInt(near); H[0] += 1; }
    }
  }
}
