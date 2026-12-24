// baker de luz: sol + céu + rebotes (entra por portas, janelas e buracos) e AO
// Árvore SAH + triângulos pré-calculados + SIMD: menos testes por raio.
const V = @Vector(3, f32);
const Node = struct { lo: V, hi: V, a: u32, n: u32 };
const Tri = struct { p: V, e1: V, e2: V, folha: bool };
var T: [*]f32 = undefined;
var F: [*]u8 = undefined; // 1 = folhagem: deixa passar metade da luz
var ids: [*]u32 = undefined;
var nodes: [*]Node = undefined;
var tri: [*]Tri = undefined;
var used: u32 = 1;
var io: [*]f32 = undefined;
var seed: u32 = 1;
fn mem(comptime X: type, n: usize) [*]X {
    const pages = (n * @sizeOf(X) + 65535) / 65536;
    const old: usize = @intCast(@wasmMemoryGrow(0, pages));
    return @ptrFromInt(old * 65536);
}
export fn init(n: u32, samples: u32) [*]f32 {
    T = mem(f32, n * 9); F = mem(u8, n); ids = mem(u32, n); nodes = mem(Node, n * 2); tri = mem(Tri, n);
    io = mem(f32, samples * 6);
    return T;
}
export fn flags() [*]u8 { return F; }
export fn buf() [*]f32 { return io; }
fn vert(t: u32, k: u32) V { const i = t * 9 + k * 3; return .{ T[i], T[i + 1], T[i + 2] }; }
fn mid(t: u32, ax: usize) f32 { const s: [3]f32 = vert(t, 0) + vert(t, 1) + vert(t, 2); return s[ax] / 3; }
const Box = struct {
    lo: V = @splat(1e9), hi: V = @splat(-1e9), n: u32 = 0,
    fn add(b: *Box, t: u32) void { for (0..3) |k| { const v = vert(t, @intCast(k)); b.lo = @min(b.lo, v); b.hi = @max(b.hi, v); } b.n += 1; }
    fn join(b: *Box, o: Box) void { b.lo = @min(b.lo, o.lo); b.hi = @max(b.hi, o.hi); b.n += o.n; }
    fn cost(b: Box) f32 { if (b.n == 0) return 0; const d: [3]f32 = b.hi - b.lo; return (d[0] * d[1] + d[1] * d[2] + d[2] * d[0]) * @as(f32, @floatFromInt(b.n)); }
};
const BINS = 12;
fn bin(v: f32, lo: f32, k: f32) usize { return @intFromFloat(@max(0, @min(BINS - 1, (v - lo) * k))); }
fn split(at: u32, a: u32, n: u32, depth: u32) void {
    var all = Box{};
    for (a..a + n) |i| all.add(ids[i]);
    nodes[at] = .{ .lo = all.lo, .hi = all.hi, .a = a, .n = n };
    if (n <= 4 or depth > 48) return;
    var best: f32 = 1e30; var bax: usize = 0; var bcut: usize = 0; var blo: f32 = 0; var bk: f32 = 0;
    for (0..3) |ax| {
        var lo: f32 = 1e9; var hi: f32 = -1e9;
        for (a..a + n) |i| { const c = mid(ids[i], ax); lo = @min(lo, c); hi = @max(hi, c); }
        if (hi - lo < 1e-5) continue;
        const k = BINS / (hi - lo);
        var b: [BINS]Box = @splat(.{});
        for (a..a + n) |i| b[bin(mid(ids[i], ax), lo, k)].add(ids[i]);
        var right: [BINS]f32 = undefined; var acc = Box{};
        var j: usize = BINS - 1;
        while (j > 0) : (j -= 1) { acc.join(b[j]); right[j] = acc.cost(); }
        acc = .{};
        for (1..BINS) |c| { acc.join(b[c - 1]); if (acc.n == 0 or acc.n == n) continue; const s = acc.cost() + right[c]; if (s < best) { best = s; bax = ax; bcut = c; blo = lo; bk = k; } }
    }
    var m: u32 = n / 2;
    if (best < 1e30) {
        var i = a; var j = a + n;
        while (i < j) {
            if (bin(mid(ids[i], bax), blo, bk) < bcut) { i += 1; } else { j -= 1; const x = ids[i]; ids[i] = ids[j]; ids[j] = x; }
        }
        m = i - a;
    }
    const c = used; used += 2;
    nodes[at].a = c; nodes[at].n = 0;
    split(c, a, m, depth + 1); split(c + 1, a + m, n - m, depth + 1);
}
export fn build(n: u32) void {
    for (0..n) |i| ids[i] = @intCast(i);
    used = 1; split(0, 0, n, 0);
    // copia na ordem das folhas, já com as arestas prontas
    for (0..n) |i| { const t = ids[i]; const p = vert(t, 0); tri[i] = .{ .p = p, .e1 = vert(t, 1) - p, .e2 = vert(t, 2) - p, .folha = F[t] == 1 }; }
}
fn dot(a: V, b: V) f32 { return @reduce(.Add, a * b); }
fn cross(a: V, b: V) V {
    return @shuffle(f32, a, undefined, [3]i32{ 1, 2, 0 }) * @shuffle(f32, b, undefined, [3]i32{ 2, 0, 1 }) -
        @shuffle(f32, a, undefined, [3]i32{ 2, 0, 1 }) * @shuffle(f32, b, undefined, [3]i32{ 1, 2, 0 });
}
fn mul(a: V, s: f32) V { return a * @as(V, @splat(s)); }
fn norm(a: V) V { return mul(a, 1 / @sqrt(dot(a, a) + 1e-20)); }
fn rnd() f32 { seed ^= seed << 13; seed ^= seed >> 17; seed ^= seed << 5; return @as(f32, @floatFromInt(seed >> 8)) / 16777216.0; }
const Hit = struct { t: f32, id: u32 };
// distância até a caixa, ou 1e30 se o raio não a alcança
fn entra(nd: *const Node, o: V, inv: V, max: f32) f32 {
    const a = (nd.lo - o) * inv; const b = (nd.hi - o) * inv;
    const near = @reduce(.Max, @min(a, b)); const far = @reduce(.Min, @max(a, b));
    return if (far < @max(near, 0) or near > max) 1e30 else near;
}
fn trace(o: V, d: V, any: bool) Hit {
    var best = Hit{ .t = 1e9, .id = 0 };
    const inv = @as(V, @splat(1)) / d;
    var st: [64]u32 = undefined; var sd: [64]f32 = undefined; var sp: usize = 0;
    var at: u32 = 0;
    if (entra(&nodes[0], o, inv, best.t) >= 1e30) return best;
    while (true) {
        const nd = &nodes[at];
        if (nd.n == 0) {
            var x = nd.a; var y = nd.a + 1;
            var dx = entra(&nodes[x], o, inv, best.t); var dy = entra(&nodes[y], o, inv, best.t);
            if (dy < dx) { const t = x; x = y; y = t; const u = dx; dx = dy; dy = u; }
            if (dx < 1e30) {
                if (dy < 1e30) { st[sp] = y; sd[sp] = dy; sp += 1; }
                at = x; continue;
            }
        } else for (nd.a..nd.a + nd.n) |i| {
            const t = &tri[i];
            const p = cross(d, t.e2); const det = dot(t.e1, p); if (@abs(det) < 1e-9) continue;
            const s = o - t.p; const u = dot(s, p) / det; if (u < 0 or u > 1) continue;
            const q = cross(s, t.e1); const v = dot(d, q) / det; if (v < 0 or u + v > 1) continue;
            const k = dot(t.e2, q) / det;
            if (k > 0.002 and k < best.t) {
                if (t.folha and rnd() < 0.5) continue;
                best = .{ .t = k, .id = @intCast(i) };
                if (any) return best;
            }
        }
        // próximo da pilha que ainda pode ter algo mais perto
        while (true) {
            if (sp == 0) return best;
            sp -= 1;
            if (sd[sp] <= best.t) break;
        }
        at = st[sp];
    }
}
const SUN = V{ 0.54, 0.73, 0.42 };
const SKY = V{ 0.62, 0.74, 1.0 };
fn sun(p: V, n: V) V {
    const d = norm(SUN + V{ rnd() - 0.5, rnd() - 0.5, rnd() - 0.5 } * @as(V, @splat(0.04)));
    const c = dot(n, d);
    if (c <= 0 or trace(p, d, true).t < 1e9) return @splat(0);
    return mul(.{ 1.25, 1.08, 0.82 }, c);
}
fn hemi(n: V) V {
    const z = rnd() * 2 - 1; const a = rnd() * 6.2831853; const r = @sqrt(1 - z * z);
    return norm(n + V{ r * @cos(a), r * @sin(a), z });
}
const REBOTES = 3; // o 4º somava quase nada
// quanto o ponto "enxerga" para um lado (0 = enfiado na parede, 1 = aberto)
fn aberto(p: V, n: V) f32 {
    var soma: f32 = 0;
    for (0..12) |_| { if (trace(p + mul(n, 0.012), hemi(n), false).t > 2.5) soma += 1; }
    return soma / 12;
}
export fn bake(count: u32, rays: u32, first: u32) void {
    for (0..count) |s| {
        seed = (first + @as(u32, @intCast(s))) *% 2654435761 | 1;
        const e = io + s * 6;
        var n = norm(.{ e[3], e[4], e[5] });
        const q = V{ e[0], e[1], e[2] };
        // parede com a face virada para dentro saía preta: usa o lado que dá para fora
        const frente = aberto(q, n);
        if (frente < 0.25 and aberto(q, mul(n, -1)) > frente + 0.3) n = mul(n, -1);
        const p = q + mul(n, 0.01);
        var ind: V = @splat(0); var open: f32 = 0;
        // sol: 2 amostras bastam; só faz mais 2 na beira da sombra
        var direct = sun(p, n); const um = direct[0]; const dois = sun(p, n); direct += dois;
        if ((um > 0) != (dois[0] > 0)) { direct += sun(p, n); direct += sun(p, n); } else direct = mul(direct, 2);
        for (0..rays) |_| {
            var o = p; var d = hemi(n); var w: V = @splat(1);
            for (0..REBOTES) |b| {
                const h = trace(o, d, false);
                if (b == 0 and h.t > 0.8) open += 1;
                if (h.t >= 1e9) { ind += w * SKY; break; }
                var m = norm(cross(tri[h.id].e1, tri[h.id].e2));
                if (dot(m, d) > 0) m = -m;
                o = o + mul(d, h.t) + mul(m, 0.01);
                w *= @splat(0.75);
                ind += w * sun(o, m);
                d = hemi(m);
            }
        }
        const k: f32 = @floatFromInt(rays);
        const ao = 0.55 + 0.45 * open / k;
        const c = mul(direct, 0.25) + mul(ind, ao / k) + V{ 0.25, 0.25, 0.28 };
        const o3: [3]f32 = c; for (o3, 0..) |x, j| e[j] = @min(255, @sqrt(x * 0.5) * 255);
    }
}
