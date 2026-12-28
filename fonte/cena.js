// Maquete 3D: relevo, casas, árvores e objetos. Unidades em metros.
// x = leste, y = norte (metros, a partir de uma origem local), z = altitude.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const V = (x, y, z) => new THREE.Vector3(x - 52, z - 619, 48 - y);
export const inverso = p => ({ x: p.x + 52, y: 48 - p.z, z: p.y + 619 });

let semente = 11;
const R = () => { semente = (semente * 16807) % 2147483647; return (semente - 1) / 2147483646; };
const entre = (a, b) => a + (b - a) * R();

// ---------- texturas desenhadas ----------
function tela(w, h, desenha, metros, metrosY = metros) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  desenha(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.repeat.set(1 / metros, 1 / metrosY);
  return t;
}
const mancha = (g, w, h, cor, n, r) => {
  for (let i = 0; i < n; i++) {
    const x0 = R() * w, y0 = R() * h, q = r * (.3 + R());
    for (const x of [x0 - w, x0, x0 + w]) for (const y of [y0 - h, y0, y0 + h]) { // repete nas bordas para não aparecer emenda
      if (x + q < 0 || x - q > w || y + q < 0 || y - q > h) continue;
      const d = g.createRadialGradient(x, y, 0, x, y, q); d.addColorStop(0, cor); d.addColorStop(1, cor.replace(/[\d.]+\)$/, '0)'));
      g.fillStyle = d; g.fillRect(x - q, y - q, 2 * q, 2 * q);
    }
  }
};
const reboco = (cor, suja = 'rgba(130,85,55,.10)', n = 12) => tela(512, 512, (g, w, h) => {
  g.fillStyle = cor; g.fillRect(0, 0, w, h);
  mancha(g, w, h, suja, n, 90); mancha(g, w, h, 'rgba(255,255,255,.16)', 14, 80);
  for (let i = 0; i < 2600; i++) { g.fillStyle = R() < .5 ? 'rgba(0,0,0,.035)' : 'rgba(255,255,255,.05)'; g.fillRect(R() * w, R() * h, 2, 2); }
}, 3);
const tijolos = (cores, junta, bw, bh, riscado) => tela(512, 512, (g, w, h) => {
  g.fillStyle = junta; g.fillRect(0, 0, w, h);
  const nx = Math.round(2 / bw), ny = Math.round(2 / bh), tw = w / nx, th = h / ny;
  for (let j = 0; j < ny; j++) for (let i = -1; i <= nx; i++) {
    const x = (i + (j % 2) * .5) * tw, y = j * th;
    g.fillStyle = cores[Math.floor(R() * cores.length)]; g.fillRect(x + 2, y + 2, tw - 4, th - 4);
    if (riscado) { g.fillStyle = 'rgba(90,30,10,.2)'; for (let k = 1; k < 4; k++) g.fillRect(x + 2, y + k * th / 4, tw - 4, 1.6); }
  }
  mancha(g, w, h, 'rgba(60,30,20,.16)', 8, 90);
}, 2);
const madeira = (a, b, larg = .14) => tela(256, 256, (g, w, h) => {
  const n = Math.round(1 / larg);
  for (let i = 0; i < n; i++) {
    g.fillStyle = i % 2 ? a : b; g.fillRect(i * w / n, 0, w / n, h);
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(i * w / n, 0, 2, h);
    for (let k = 0; k < 7; k++) { g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect((i + R()) * w / n, 0, 1, h); }
  }
}, 1);

const M = (o) => new THREE.MeshStandardMaterial({ roughness: .88, metalness: 0, ...o });
function criaMateriais() {
  const lajotas = tela(512, 512, (g, w, h) => {
    g.fillStyle = '#b9ab98'; g.fillRect(0, 0, w, h);
    const cs = ['#c69c74', '#a97e5c', '#d8bd98', '#8f6d55', '#b98a63', '#cdb08c'];
    for (let j = 0; j < 22; j++) { let x = -R() * 80; while (x < w) { const l = 50 + R() * 110; g.fillStyle = cs[Math.floor(R() * 6)]; g.fillRect(x + 1, j * h / 22 + 1, l - 2, h / 22 - 2); x += l; } }
  }, 1.4);
  const terra = tela(1024, 512, (g, w, h) => {
    const c = [[0, '#4b2a1e'], [.05, '#6b3524'], [.2, '#93432b'], [.5, '#a64f33'], [.78, '#8a4a38'], [1, '#6d5148']];
    const d = g.createLinearGradient(0, 0, 0, h); c.forEach(([p, q]) => d.addColorStop(p, q)); g.fillStyle = d; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 9; k++) {
      const y0 = 40 + k * 52; g.beginPath();
      for (let x = 0; x <= w; x += 8) g.lineTo(x, y0 + 7 * Math.sin(x / w * Math.PI * 4 + k) + 4 * Math.sin(x / w * Math.PI * 10 + k * 2));
      g.strokeStyle = k % 2 ? 'rgba(60,20,10,.28)' : 'rgba(255,200,160,.14)'; g.lineWidth = 4 + 10 * R(); g.stroke();
    }
    for (let i = 0; i < 520; i++) { const y = h * Math.pow(R(), .6); g.fillStyle = ['#7b4a3a', '#c07a55', '#5a2c20', '#b8a08e'][i % 4]; g.globalAlpha = .55; g.beginPath(); g.ellipse(R() * w, y, 2 + R() * 7, 2 + R() * 4, R() * 3, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }, 14, 9);
  return {
    salmao: M({ map: reboco('#e9b793') }), creme: M({ map: reboco('#efe0c4', 'rgba(120,100,70,.18)') }),
    branco: M({ map: reboco('#fbf6ec', 'rgba(170,140,110,.07)') }), cinza: M({ map: reboco('#aaa598', 'rgba(60,40,20,.3)', 22) }),
    concreto: M({ map: reboco('#a59f94', 'rgba(40,35,30,.3)', 26) }), concretoClaro: M({ map: reboco('#c9c2b4', 'rgba(60,50,40,.2)') }),
    amarelo: M({ map: reboco('#d9b563', 'rgba(240,235,220,.6)', 20) }), vizinho: M({ map: reboco('#d8cfbd', 'rgba(90,70,50,.12)') }),
    vinho: M({ map: reboco('#6a3a32') }),
    bloco: M({ map: tijolos(['#d9763f', '#e08548', '#c9652f', '#d47036', '#e39155'], '#a89a8a', .286, .2, true) }),
    tijolo: M({ map: tijolos(['#a8512f', '#b9623a', '#96462a', '#bd6b45'], '#c3ad97', .25, .1) }),
    pedra: M({ map: lajotas }), terra: M({ map: terra, roughness: 1 }),
    madeira: M({ map: madeira('#7a4a2c', '#6c3f25') }), madeiraClara: M({ map: madeira('#d8a070', '#cf9462') }),
    madeiraVelha: M({ map: madeira('#a39684', '#8d8070') }), forro: M({ map: madeira('#8d5a48', '#83503f', .1) }), forroClaro: M({ map: madeira('#ead2bd', '#e2c6ae', .1) }),
    porta: M({ map: madeira('#4d2618', '#44200f', .33), roughness: .6 }), azulado: M({ color: '#7fa79c' }),
    ferro: M({ color: '#26221f', roughness: .55, metalness: .3 }), ferrugem: M({ color: '#9a4f2c' }), tela: M({ color: '#b9b3a8', metalness: .4, roughness: .5 }),
    preto: M({ color: '#1b1a1c' }), sombrite: M({ color: '#1f2422', side: THREE.DoubleSide, transparent: true, opacity: .5, depthWrite: false }),
    folhagem: M({ color: '#5c9444' }), suculenta1: M({ color: '#7fb596' }), suculenta2: M({ color: '#a9c07a' }), suculenta3: M({ color: '#b07f90' }), flor1: M({ color: '#e2467c' }), flor2: M({ color: '#f5b92e' }), flor3: M({ color: '#9d62d2' }), flor4: M({ color: '#ee6a3c' }), azul: M({ color: '#3e8fc4', roughness: .5 }), azulClaro: M({ color: '#7cc0e2', roughness: .5 }),
    metal: M({ color: '#d5d6d3', roughness: .35, metalness: .4 }), carro: M({ color: '#7d858b', roughness: .35, metalness: .12 }), borracha: M({ color: '#17171a' }),
    vermelho: M({ color: '#b3202a' }), palha: M({ color: '#d2b36e', roughness: 1 }), brancoLiso: M({ color: '#f2f0ea' }), rosa: M({ color: '#d8a08e' }),
    vidro: M({ color: '#3a4d5a', roughness: .2, metalness: .1, emissive: '#ffb347', emissiveIntensity: 0 }),
    // garagem da Vó
    pvc: M({ map: madeira('#f4ece0', '#ede3d4', .1), side: 2 }), tabua: M({ map: tela(512, 512, (g, w, h) => { const n = 9; for (let i = 0; i < n; i++) { g.fillStyle = ['#e8dcc6', '#dfd1b8', '#ece2cf'][i % 3]; g.fillRect(i * w / n, 0, w / n, h); g.fillStyle = 'rgba(40,30,20,.55)'; g.fillRect(i * w / n, 0, 2.5, h); } for (let i = 0; i < 70; i++) { g.fillStyle = ['#b98a72', '#a7a093', '#c99c84', '#8f897e'][i % 4]; g.globalAlpha = .3; g.beginPath(); g.ellipse(R() * w, h * R(), 3 + R() * 9, 5 + R() * 26, 0, 0, 7); g.fill(); } g.globalAlpha = 1; }, 1.9) }),
    madeiraRosa: M({ color: '#d9b39a' }), madeiraMesa: M({ color: '#8c7a5c' }), amareloQueimado: M({ map: reboco('#c0913f', 'rgba(90,60,20,.3)', 20) }), dourado: M({ color: '#e0b02e', roughness: .35, metalness: .25 }), pinheiro: M({ color: '#2f5230', flatShading: true }), tijoloVidro: M({ color: '#cfe4e6', roughness: .15, emissive: '#bfe0e6', emissiveIntensity: .25 }),
    florido: M({ map: tela(128, 128, (g, w, h) => { g.fillStyle = '#efe6d2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 7; i++) { const x = R() * w, y = R() * h; g.fillStyle = i % 2 ? '#7a6a50' : '#a8956f'; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * 1.26) * 9, y + Math.sin(k * 1.26) * 9, 9, 5, k * 1.26, 0, 7); g.fill(); } } }, .4) }),
    listrado: M({ side: 2, map: tela(64, 64, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#ece8e2' : '#3a3438'; g.fillRect(0, i * 16, w, 16); } }, .28) }), verdeToalha: M({ color: '#6f9a4c', side: 2 }), azulToalha: M({ color: '#8db4d8', side: 2 }), gatoTricolor: M({ color: '#5b4a3f' }), carroEscuro: M({ color: '#6b6b73', roughness: .32, metalness: .15 }),
    vidroApagado: M({ color: '#3a4d5a', roughness: .2, metalness: .1 }),
    lampada: M({ color: '#fff3d0', emissive: '#ffcf7a', emissiveIntensity: 0 }),
    escuro: M({ color: '#2c2522' }), interior: M({ color: '#6e5a4b' }), plinto: M({ map: madeira('#8a5a38', '#7c4f30', .5), roughness: .6 }),
  };
}

// ---------- peças de construção ----------
class Obra {
  constructor(mats, ox, oy, graus, nome) {
    this.m = mats; this.ox = ox; this.oy = oy; this.t = graus * Math.PI / 180;
    this.g = new THREE.Group(); this.g.position.set(ox - 52, 0, 48 - oy); this.g.rotation.y = this.t; this.g.name = nome;
  }
  mundo(u, v) { const c = Math.cos(this.t), s = Math.sin(this.t); return [this.ox + u * c - v * s, this.oy + u * s + v * c]; }
  add(geo, mat, sombra = true) { const k = new THREE.Mesh(geo, typeof mat === 'string' ? this.m[mat] : mat); k.castShadow = sombra; k.receiveShadow = true; this.g.add(k); return k; }
  caixa(u0, u1, v0, v1, z0, z1, mat) {
    const a = u1 - u0, b = z1 - z0, c = v1 - v0, g = new THREE.BoxGeometry(a, b, c), uv = g.attributes.uv;
    const e = [[c, b], [c, b], [a, c], [a, c], [a, b], [a, b]];
    for (let i = 0; i < 24; i++) { const [p, q] = e[i >> 2]; uv.setXY(i, uv.getX(i) * p, uv.getY(i) * q); }
    const k = this.add(g, mat); k.position.set((u0 + u1) / 2, (z0 + z1) / 2 - 619, -(v0 + v1) / 2); return k;
  }
  // caixa ao longo de um eixo: 'u' (parede leste–oeste) ou 'v' (norte–sul)
  peca(e, a0, a1, p0, p1, z0, z1, mat) { return e === 'u' ? this.caixa(a0, a1, p0, p1, z0, z1, mat) : this.caixa(p0, p1, a0, a1, z0, z1, mat); }
  // parede com topo inclinado e furos
  parede(e, pos, a0, a1, z0, topo, mat, furos = [], esp = .16) {
    const s = new THREE.Shape(); s.moveTo(a0, z0 - 619); s.lineTo(a1, z0 - 619);
    (Array.isArray(topo) ? [...topo].reverse() : [[a1, topo], [a0, topo]]).forEach(([a, z]) => s.lineTo(a, z - 619));
    for (const [b0, b1, y0, y1] of furos) { const h = new THREE.Path(); h.moveTo(b0, y0 - 619); h.lineTo(b0, y1 - 619); h.lineTo(b1, y1 - 619); h.lineTo(b1, y0 - 619); s.holes.push(h); }
    const k = this.add(new THREE.ExtrudeGeometry(s, { depth: esp, bevelEnabled: false }), mat);
    if (e === 'u') k.position.z = -(pos + esp); else { k.rotation.y = Math.PI / 2; k.position.x = pos; }
    return k;
  }
  janela(e, pos, a0, a1, z0, z1, { fora = 1, quadro = 'porta', nx = 2, ny = 3, grade = false, venez = false } = {}) {
    const p = pos + .05, f = .055, q = (a, b, c, d, m = quadro, g = .06) => this.peca(e, a, b, p - g / 2, p + g / 2, c, d, m);
    if (venez) { for (let z = z0; z < z1; z += .09) q(a0, a1, z, z + .06, quadro, .05); q(a0, a1, z0, z1, 'escuro', .02); }
    else { q(a0, a1, z0, z1, this.apagada ? 'vidroApagado' : 'vidro', .02); for (let i = 1; i < nx; i++) { const a = a0 + (a1 - a0) * i / nx; q(a - .02, a + .02, z0, z1); } for (let i = 1; i < ny; i++) { const z = z0 + (z1 - z0) * i / ny; q(a0, a1, z - .015, z + .015); } }
    q(a0 - f, a0, z0 - f, z1 + f, quadro, .2); q(a1, a1 + f, z0 - f, z1 + f, quadro, .2); q(a0, a1, z1, z1 + f, quadro, .2); q(a0 - .06, a1 + .06, z0 - f, z0, quadro, .24);
    if (grade) { const d = pos + (fora > 0 ? .26 : -.12); for (let a = a0 - .05; a <= a1 + .06; a += .13) this.peca(e, a, a + .018, d, d + .018, z0 - .06, z1 + .06, 'brancoLiso'); for (const z of [z0 - .05, (z0 + z1) / 2, z1 + .04]) this.peca(e, a0 - .06, a1 + .08, d, d + .018, z, z + .018, 'brancoLiso'); }
  }
  porta(e, pos, a0, a1, z0, z1, mat = 'porta') {
    this.peca(e, a0, a1, pos + .02, pos + .08, z0, z1, mat); const f = .06;
    this.peca(e, a0 - f, a0, pos - .02, pos + .18, z0, z1 + f, 'porta'); this.peca(e, a1, a1 + f, pos - .02, pos + .18, z0, z1 + f, 'porta'); this.peca(e, a0, a1, pos - .02, pos + .18, z1, z1 + f, 'porta');
  }
  // placa inclinada: z(u,v) dá o topo
  placa(u0, u1, v0, v1, z, esp, mat) {
    const g = new THREE.BoxGeometry(1, 1, 1), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) < 0 ? u0 : u1, v = p.getZ(i) > 0 ? v0 : v1, top = p.getY(i) > 0;
      p.setXYZ(i, u, z(u, v) - 619 - (top ? 0 : esp), -v); uv.setXY(i, u, i >> 2 === 2 || i >> 2 === 3 ? v : (top ? esp : 0) + v);
    }
    g.computeVertexNormals(); return this.add(g, mat);
  }
  // telhado ondulado com a foto real do drone por cima
  telhado(u0, u1, v0, v1, z, onda, passo, amp, mat, degrau = 0) {
    const L = onda === 'v' ? v1 - v0 : u1 - u0, C = onda === 'v' ? u1 - u0 : v1 - v0;
    const n = Math.round(L / passo) * 6, k = degrau ? Math.round(C / degrau) * 2 : 4, P = [], U = [], I = [];
    for (let j = 0; j <= k; j++) for (let i = 0; i <= n; i++) {
      const a = i / n, b = degrau ? (Math.floor(j / 2) + (j % 2 ? .98 : 0)) / (k / 2) : j / k;
      const u = onda === 'v' ? u0 + (u1 - u0) * Math.min(b, 1) : u0 + (u1 - u0) * a, v = onda === 'v' ? v0 + (v1 - v0) * a : v0 + (v1 - v0) * Math.min(b, 1);
      const s = Math.sin(a * L / passo * Math.PI * 2);
      let h = z(u, v) + amp * s; if (degrau) h += (j % 2 ? 1 : 0) * .03 * (z(u1, v1) >= z(u0, v0) ? -1 : 1);
      P.push(u, h - 619, -v); const [x, y] = this.mundo(u, v); U.push((x - 24) / 51, (y - 24) / 54);
      if (i < n && j < k) { const q = j * (n + 1) + i; onda === 'v' ? I.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2) : I.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    return this.add(g, mat);
  }
  cilindro(u, v, r0, r1, z0, z1, mat, lados = 16) { const k = this.add(new THREE.CylinderGeometry(r1, r0, z1 - z0, lados), mat); k.position.set(u, (z0 + z1) / 2 - 619, -v); return k; }
  bola(u, v, z, r, mat, ey = 1, ex = 1, ez = 1) { const k = this.add(new THREE.SphereGeometry(r, 14, 10), mat); k.position.set(u, z - 619, -v); k.scale.set(ex, ey, ez); return k; }
  viga(a, b, larg, mat) { // a,b: [u,v,z]
    const p = new THREE.Vector3(a[0], a[2] - 619, -a[1]), q = new THREE.Vector3(b[0], b[2] - 619, -b[1]), k = this.add(new THREE.BoxGeometry(larg, larg, p.distanceTo(q)), mat);
    k.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), q.clone().sub(p).normalize()); k.position.copy(p).add(q).multiplyScalar(.5); return k;
  }
  // junta as peças por material para desenhar rápido
  fecha() {
    const por = new Map();
    for (const k of [...this.g.children]) {
      if (!k.isMesh) continue; k.updateMatrix(); let g = k.geometry.index ? k.geometry.toNonIndexed() : k.geometry.clone(); g.applyMatrix4(k.matrix);
      for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
      if (!por.has(k.material)) por.set(k.material, []); por.get(k.material).push(g); this.g.remove(k); k.geometry.dispose();
    }
    for (const [m, gs] of por) { const k = new THREE.Mesh(mergeGeometries(gs), m); k.castShadow = k.receiveShadow = true; this.g.add(k); }
    return this.g;
  }
}

// ---------- construções ----------
function casaVo(m, tex) {
  const o = new Obra(m, 61.33, 49.4, 2.6, 'vo'), t = new Obra(m, 61.33, 49.4, 2.6, 'tampa'), F = tex.telha, r = 3.62; // t = telhado da garagem, que se levanta no tour
  const z = u => u < r ? 624.38 + (625.08 - 624.38) * u / r : 625.08 - .222 * (u - r);
  // V0 = parede dos fundos da casa; dali para o sul é tudo garagem coberta
  const W0 = .32, W1 = 6.38, V0 = 5.2, V1 = 16.5, oit = f => [[W0, z(W0) - .1], [r, z(r) - .1], [f, z(f) - .1]];
  // paredes
  o.parede('v', W0, V0, V1, 620.2, z(W0) - .1, 'creme', [[8, 9.1, 622.3, 623.4]]);
  o.janela('v', W0, 8, 9.1, 622.3, 623.4, { fora: -1 });
  o.parede('v', W1 - .16, V0, 14.3, 620.2, z(W1) - .1, 'salmao', [[11.3, 12.5, 622, 623.15], [6.4, 7.2, 622.75, 623.7]]);
  o.janela('v', W1 - .1, 11.3, 12.5, 622, 623.15, { grade: true }); o.janela('v', W1 - .1, 6.4, 7.2, 622.75, 623.7, { nx: 1, ny: 5, quadro: 'madeiraClara' });
  const x0 = 4.15; // varandinha
  o.parede('u', V1 - .16, W0, W1, 620.2, oit(W1), 'creme', [[1.35, 2.85, 621.95, 623.2], [x0 + .1, W1 - .22, 621.32, 623.72]]);
  o.janela('u', V1 - .1, 1.35, 2.85, 621.95, 623.2, { grade: true, nx: 4 });
  o.parede('v', W1 - .16, 14.3, V1, 620.2, z(W1) - .1, 'salmao', [[14.45, V1 - .22, 621.32, 623.72]]);
  o.parede('u', 14.3, x0, W1, 621.2, 624.3, 'salmao'); o.parede('v', x0, 14.3, V1, 621.2, 624.4, 'creme');
  o.caixa(x0, W1 - .02, 14.3, V1 - .02, 620.3, 621.32, 'salmao'); o.caixa(x0 + .1, W1 - .1, 14.4, V1 - .1, 621.32, 621.34, tex.lajota);
  o.porta('u', 14.42, 4.5, 5.3, 621.34, 623.4); for (const [a, b] of [[5.5, 5.62], [5.8, 5.92]]) o.caixa(a, b, 14.44, 14.5, 622 + (a > 5.7 ? .15 : 0), 623.2 + (a > 5.7 ? .1 : 0), 'vidro');
  o.caixa(W0, W1, V1, V1 + .05, z(W0) - .22, z(W0) - .14, 'salmao');
  // degraus da entrada
  for (let i = 0; i < 4; i++) { o.caixa(4.4 + i * .52, 4.92 + i * .52, V1, V1 + .8, 620, 621.24 - i * .23, i ? 'salmao' : 'creme'); o.caixa(4.4 + i * .52, 4.94 + i * .52, V1, V1 + .82, 621.24 - i * .23, 621.28 - i * .23, tex.lajota); }
  o.caixa(6.4, 7.2, 14.8, 16.6, 619.8, 620.62, tex.lajota); o.caixa(6.4, 7.0, 12.6, 14.8, 620.3, 620.95, 'concretoClaro');
  // telhado, forro e beirais
  const T0 = 0, T1 = 6.85, B0 = 0, B1 = 17.05;
  o.placa(T0, r, V0, B1, z, .09, 'forroClaro'); o.placa(r, T1, V0, B1, z, .09, 'forroClaro'); t.placa(T0, r, B0, V0 + .02, z, .09, 'pvc'); t.placa(r, T1, B0, V0 + .02, z, .09, 'pvc');
  for (const [q, b0, b1] of [[t, B0, V0], [o, V0, B1]]) {
    q.telhado(T0, r + .03, b0, b1, u => z(u) + .035, 'v', .2, .03, F); q.telhado(r - .03, T1, b0, b1, u => z(u) + .035, 'v', .2, .03, F);
    const n = Math.round((b1 - b0) / 1.8); for (let i = 0; i < n; i++) { const b = b0 + i * (b1 - b0) / n; q.caixa(r - .13, r + .13, b, b + (b1 - b0) / n + .03, z(r) + .02, z(r) + .1, tex.telha2); }
    q.caixa(T0 - .02, T0 + .04, b0, b1, z(0) - .16, z(0) + .03, 'metal');
  }
  // ar-condicionado
  o.caixa(W1, W1 + .36, 13.1, 13.9, 623.05, 623.6, 'brancoLiso'); o.cilindro(W1 + .37, 13.4, .2, .2, 623.2, 623.21, 'ferro').rotation.z = Math.PI / 2;
  garagemVo(o, t, m, tex, z, r);
  const casa = o.fecha(), tampa = t.fecha(), g = new THREE.Group(); g.name = 'vo'; tampa.children.forEach(k => { k.material = k.material.clone(); k.material.transparent = true; });
  g.userData.tampa = tampa; g.add(casa, tampa, carro(m, 69.75, 54.6, 2.6, 621.72, 0, 'carroEscuro', true)); return g;
}
// garagem em L da Vó, refeita com as fotos de dentro e com o contorno novo do desenho
function garagemVo(o, t, m, tex, z, r) {
  const P = 621.72, Q = 622.78, W0 = .32, g0 = 6.45, g1 = 9.92, h0 = 1.45, h1 = 8.95, zg = (u, v) => 624.35 - .02 * (v - h0), V = 5.2, S = 2.9, K = 2.6;
  // cobertura do carro e viga da entrada
  t.placa(g0, g1, h0, h1, zg, .1, 'pvc'); t.telhado(g0, g1 + .05, h0 - .05, h1, (u, v) => zg(u, v) + .04, 'u', .2, .028, tex.telha);
  o.caixa(6.38, g1, h1, h1 + .18, 623.72, 624.36, 'salmao');
  o.parede('v', g1 - .18, 1.2, h1 + .18, 620.9, 624.2, 'salmao', [[1.8, 3.2, 623.5, 623.85]], .18); // tijolos de vidro
  for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) o.caixa(g1 - .15, g1 - .03, 1.81 + i * .2, 1.99 + i * .2, 623.51 + j * .175, 623.67 + j * .175, 'tijoloVidro');
  o.caixa(7.05, g1, 1.12, 1.3, 621.3, 622.86, 'tijolo'); o.caixa(7.03, g1, 1.08, 1.33, 622.86, 622.95, 'salmao');
  // paredes do fundo: lateral com janela, quartinho no canto e parede da cozinha
  o.parede('v', W0, .45, V, 620.2, z(W0) - .1, 'salmao', [[1.05, 2.35, 622.85, 623.6]]); o.janela('v', W0, 1.05, 2.35, 622.85, 623.6, { nx: 1, ny: 4, quadro: 'madeiraVelha', fora: -1 });
  o.parede('u', S, W0, K, 621.3, [[W0, z(W0) - .1], [K, z(K) - .1]], 'salmao');
  o.parede('v', K - .16, S, V, 621.3, z(K) - .1, 'salmao', [[4.35, 5.08, P, P + 2]]); o.caixa(K - .1, K - .04, 4.35, 5.08, P, P + 2, 'madeiraClara');
  o.parede('u', V, W0, 6.38, 620.2, [[W0, z(W0) - .1], [r, z(r) - .1], [6.38, z(6.38) - .1]], 'salmao', [[3.75, 4.5, P, P + 2.05]]); o.caixa(3.7, 4.55, V + .3, V + .34, P, P + 2.1, 'escuro');
  { const k = o.caixa(0, .74, 0, .05, P + .02, P + 2.02, 'madeiraClara'); k.position.set(4.5 + .14, k.position.y, -(V - .36)); k.rotation.y = 1.2; o.caixa(3.69, 3.75, V - .03, V + .18, P, P + 2.1, 'madeiraClara'); o.caixa(4.5, 4.56, V - .03, V + .18, P, P + 2.1, 'madeiraClara'); o.caixa(3.69, 4.56, V - .03, V + .18, P + 2.05, P + 2.11, 'madeiraClara'); }
  // frente para o quintal: tábuas descascadas, coluna redonda, pilar, mureta e o poste antigo
  t.parede('u', .12, .05, 7.0, 623.93, [[.05, z(.05) - .1], [r, z(r) - .1], [6.85, z(6.85) - .1], [7.0, 624.2]], 'tabua', [], .05);
  t.placa(0, r, -.03, .06, u => z(u) + .01, .15, 'madeiraRosa'); t.placa(r, 6.9, -.03, .06, u => z(u) + .01, .15, 'madeiraRosa');
  o.caixa(.2, 6.45, .3, .5, 621.5, Q + .32, 'salmao'); o.caixa(.15, 6.4, .12, .32, 622.3, Q + .1, 'concreto');
  o.cilindro(1.9, .4, .13, .13, Q + .3, 623.95, 'brancoLiso', 20); o.caixa(6.42, 6.98, 1.28, 1.8, 621.3, 624.1, 'salmao'); o.caixa(6.98, 7.3, 1.3, 1.72, 623.35, 623.75, 'concretoClaro');
  o.caixa(.02, .34, -.35, .0, 622.3, 624.22, 'madeiraVelha');
  // escadinha que desce do quintal, com o caimento para a esquerda
  for (let i = 0; i < 4; i++) o.caixa(7.62 - (i + 1) * .32, 7.62 - i * .32, .5, 1.22, 621.4, Q - .02 - (i + 1) * .21, 'amareloQueimado');
  // viga de madeira com festão e bolas de Natal
  o.caixa(6.56, 6.72, 1.5, V, 624.0, 624.17, 'madeiraClara'); t.caixa(.3, 6.6, 2.0, 2.1, 624.08, 624.18, 'madeiraClara'); o.caixa(W0, K, S, V, 621.3, P, tex.lajota);
  for (let i = 0; i < 72; i++) { const f = i / 24, v = 1.7 + f * 1.1, h = 624.02 - .34 * Math.sin((f % 1) * Math.PI), k = o.add(new THREE.IcosahedronGeometry(.045, 0), 'dourado'); k.position.set(6.52 + .02 * Math.sin(i * 2), h - 619, -v); k.rotation.set(i, i * 2, 0); }
  for (let i = 0; i < 4; i++) o.bola(6.5, 1.72 + i * 1.09, 623.9, .1, 'vermelho');
  // lavanderia: gaveteiro, tanque, máquina e escrivaninha
  o.caixa(.5, 1.0, .8, 1.95, P, P + .95, 'rosa'); for (let i = 0; i < 4; i++) o.caixa(1.0, 1.02, .84, 1.91, P + .05 + i * .22, P + .23 + i * .22, 'creme');
  o.caixa(.5, 1.0, 2.1, 2.75, P + .6, P + .85, 'brancoLiso'); o.caixa(.55, .95, 2.15, 2.7, P + .851, P + .853, 'metal'); o.cilindro(.75, 2.4, .04, .04, P, P + .6, 'brancoLiso', 8); o.cilindro(1.05, 1.55, .15, .18, P, P + .32, 'metal', 14);
  o.caixa(1.12, 1.68, 2.3, 2.86, P, P + .92, 'brancoLiso'); o.caixa(1.16, 1.64, 2.34, 2.7, P + .92, P + .94, 'metal'); o.caixa(1.12, 1.68, 2.76, 2.86, P + .92, P + 1.04, 'brancoLiso'); o.caixa(1.2, 1.5, 2.4, 2.6, P + .94, P + 1.0, 'vermelho');
  o.caixa(1.76, 2.56, 2.0, 2.05, P + .7, P + .76, 'brancoLiso'); o.caixa(1.74, 2.58, 1.98, 2.86, P + .74, P + .78, 'brancoLiso'); o.caixa(2.2, 2.56, 2.02, 2.84, P + .08, P + .74, 'brancoLiso'); o.caixa(1.76, 1.8, 2.02, 2.84, P + .08, P + .74, 'brancoLiso'); for (let i = 0; i < 4; i++) { o.caixa(2.22, 2.54, 2.0, 2.02, P + .12 + i * .155, P + .25 + i * .155, 'creme'); o.bola(2.38, 1.99, P + .185 + i * .155, .018, 'ferro'); }
  o.caixa(1.9, 2.35, S - .22, S, P + 1.35, P + 1.38, 'brancoLiso'); o.caixa(1.95, 2.1, S - .18, S - .06, P + 1.38, P + 1.62, 'azul'); o.caixa(2.14, 2.3, S - .18, S - .06, P + 1.38, P + 1.58, 'dourado');
  // armário com vidro e porta-lenha
  o.caixa(K, K + .48, 3.0, 4.2, P, P + .92, 'creme'); for (let i = 0; i < 3; i++) o.caixa(K + .48, K + .5, 3.04 + i * .39, 3.38 + i * .39, P + .08, P + .84, 'brancoLiso'); o.caixa(K, K + .36, 3.0, 4.2, P + 1.05, P + 1.85, 'creme'); o.caixa(K + .36, K + .37, 3.05, 4.15, P + 1.1, P + 1.74, 'vidroApagado'); o.caixa(K + .37, K + .38, 3.05, 4.15, P + 1.41, P + 1.44, 'creme'); o.caixa(K, K + .1, 3.0, 4.2, P + .92, P + 1.05, 'creme');
  for (let i = 0; i < 5; i++) o.caixa(K + .06, K + .3, 3.06 + i * .22, 3.24 + i * .22, P + 1.85, P + 1.97 + (i % 2) * .06, i % 2 ? 'preto' : 'dourado');
  o.caixa(2.68, 2.95, 2.62, 2.86, P, P + .9, 'madeira'); for (let i = 0; i < 6; i++) o.viga([2.72 + i * .04, 2.74, P + .85], [2.66 + i * .06, 2.7, P + 1.12], .03, 'madeira');
  // varal com as toalhas
  for (const u of [W0 + .15]) o.viga([u, 1.35, 623.62], [5.0, 1.35, 623.66], .012, 'preto');
  const pano = (a, b, h, mat) => { const g = new THREE.PlaneGeometry(b - a, h, 6, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .03 * Math.sin(p.getX(i) * 14) * (.5 - p.getY(i) / h)); g.computeVertexNormals(); const k = o.add(g, mat); k.position.set((a + b) / 2, 623.63 - h / 2 - 619, -1.35); };
  pano(1.0, 1.55, .42, 'listrado'); pano(1.68, 2.2, .5, 'verdeToalha'); pano(2.75, 3.3, .55, 'azulToalha');
  // mesa, cadeiras floridas, cesta vermelha e a gatinha deitada
  const t0 = 4.35, t1 = 5.85, s0 = 2.45, s1 = 3.3; o.caixa(t0, t1, s0, s1, P + .72, P + .78, 'madeiraMesa'); o.caixa(t0 + .06, t1 - .06, s0 + .06, s1 - .06, P + .62, P + .72, 'madeiraMesa'); for (const [a, b] of [[t0, s0], [t1 - .09, s0], [t0, s1 - .09], [t1 - .09, s1 - .09]]) o.caixa(a, a + .09, b, b + .09, P, P + .72, 'madeiraMesa');
  o.caixa(4.95, 5.7, 2.7, 3.02, P + .78, P + .785, 'brancoLiso'); o.caixa(4.42, 4.68, 2.8, 3.0, P + .78, P + .8, 'brancoLiso');
  const cad = (u, v, a) => { const q = new Obra(m, 0, 0, 0, ''), T = 'madeiraMesa'; for (const [x, y] of [[-.2, -.2], [.16, -.2], [-.2, .16], [.16, .16]]) q.caixa(x, x + .04, y, y + .04, P, P + (y > 0 ? 1.0 : .44), T); q.caixa(-.2, .2, -.2, .2, P + .43, P + .49, 'florido'); q.caixa(-.2, .2, .165, .195, P + .94, P + 1.02, T); q.caixa(-.1, .1, .15, .19, P + .55, P + .96, 'florido'); q.caixa(-.2, .2, .17, .19, P + .53, P + .57, T); q.g.position.set(u, 0, -v); q.g.rotation.y = a; q.g.updateMatrix(); for (const k of [...q.g.children]) { k.updateMatrix(); k.applyMatrix4(q.g.matrix); o.g.add(k); } };
  cad(4.75, 2.18, Math.PI); cad(5.5, 2.0, Math.PI - .5); cad(4.05, 2.9, Math.PI / 2); cad(4.8, 3.62, 0); cad(5.4, 3.62, .15); cad(6.12, 2.85, -Math.PI / 2);
  o.cilindro(5.05, 2.9, .1, .14, P + .78, P + .9, 'madeira', 12); for (let i = 0; i < 26; i++) { const a = i * 2.4, q = .15 * Math.sqrt(i / 26), k = o.add(new THREE.OctahedronGeometry(.055, 0), i % 5 ? 'vermelho' : 'folhagem'); k.position.set(5.05 + Math.cos(a) * q, P + 1.0 + .14 * (1 - i / 26) - 619, -(2.9 + Math.sin(a) * q)); k.rotation.set(i, i, i); }
  gato(o, 5.45, 2.88, P + .785, 'gatoTricolor', 'madeiraClara');
  // árvore de Natal, botijão e lampião
  for (let i = 0; i < 4; i++) o.cilindro(5.35, 4.85, .3 - i * .06, .07 - i * .015, P + .2 + i * .24, P + .55 + i * .25, 'pinheiro', 9); o.cilindro(5.35, 4.85, .05, .05, P, P + .25, 'madeira', 8); for (let i = 0; i < 26; i++) { const a = i * 2.4, h = i / 26; o.bola(5.35 + Math.cos(a) * (.29 - .24 * h), 4.85 + Math.sin(a) * (.29 - .24 * h), P + .28 + h * .95, .028, i % 3 ? 'dourado' : 'vermelho'); }
  o.cilindro(5.95, 4.8, .17, .17, P, P + .4, 'cinza', 16); o.cilindro(5.95, 4.8, .08, .08, P + .4, P + .52, 'cinza', 10);
  o.caixa(K + .1, K + .24, 4.24, 4.38, 623.55, 623.78, 'preto'); o.viga([K + .17, 4.31, 623.78], [K + .17, 4.31, 624.6], .015, 'preto'); t.bola(3.6, 3.2, 624.72, .06, 'lampada'); t.bola(8.2, 4.6, 624.12, .06, 'lampada');
  // antena
  o.viga([7.2, 9.15, 624.2], [7.2, 9.3, 624.6], .05, 'metal'); const d = o.add(new THREE.SphereGeometry(.42, 20, 8, 0, 7, 0, .75), new THREE.MeshStandardMaterial({ color: '#e4e2dc', side: 2 })); d.position.set(7.2, 5.95, -9.75); d.rotation.set(2.2, 0, .2); d.scale.set(1, .8, 1);
}
function gato(o, u, v, z, cor, claro) {
  o.bola(u, v, z + .075, .1, cor, .7, 1.7); o.bola(u + .2, v, z + .12, .065, cor); o.bola(u + .24, v, z + .1, .035, claro); o.bola(u - .05, v + .05, z + .09, .06, claro, .7, 1.2); for (const d of [-.03, .03]) o.cilindro(u + .2, v + d, .026, .002, z + .16, z + .215, cor, 4); o.viga([u - .17, v, z + .04], [u - .3, v - .12, z + .03], .03, cor);
}
// o cachorro preto das fotos, de coleira vermelha
function cachorro(m, x, y, z, graus, e) {
  const o = new Obra(m, x, y, graus, 'cao'); const c = [0, 0, z], b = (u, v, h, r, ey = 1, ex = 1, ez = 1) => o.bola(u * e, v * e, z + h * e, r * e, 'preto', ey, ex, ez);
  b(0, 0, .3, .17, .95, 1.35, .9); b(-.27, 0, .5, .115); b(-.39, 0, .47, .06, .8, 1.4); for (const d of [-.09, .09]) { b(-.24, d, .5, .06, 1.2, .8, .45); o.cilindro(-.17 * e, d * .9 * e, .04 * e, .045 * e, z, z + .28 * e, 'preto', 8); o.cilindro(.16 * e, d * .9 * e, .04 * e, .05 * e, z, z + .26 * e, 'preto', 8); }
  o.viga([.2 * e, 0, z + .36 * e], [.42 * e, 0, z + .56 * e], .035 * e, 'preto'); o.cilindro(-.2 * e, 0, .1 * e, .1 * e, z + .4 * e, z + .43 * e, 'vermelho', 12); return o.fecha();
}
function carro(m, x = 68.95, y = 60.05, graus = 2.6, chao = 621.33, rampa = -.1, cor = 'carro', perua = false) {
  const o = new Obra(m, x, y, graus, 'carro'), z = 619, s = new THREE.Shape(), T = -.05;
  // perfil lateral, traseira para o norte
  (perua ? [[-2.0, .3], [-2.02, .62], [-1.85, .82], [-1.0, .95], [-.4, 1.44], [1.75, 1.48], [2.02, 1.0], [2.05, .35]] : [[-1.93, .3], [-1.95, .62], [-1.75, .8], [-.95, .93], [-.35, 1.42], [1.2, 1.46], [1.72, 1.02], [1.9, .95], [1.93, .35]]).forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b));
  const c = new THREE.ExtrudeGeometry(s, { depth: 1.42, bevelEnabled: true, bevelSize: .09, bevelThickness: .1, bevelSegments: 3 });
  const k = o.add(c, cor); k.rotation.y = Math.PI / 2; k.position.set(-.71, z - 619 + T, 0);
  for (const a of [-1.2, 1.2]) for (const b of [-.78, .78]) { const w = o.cilindro(b, a, .3, .3, z + .2, z + .4, 'borracha', 20); w.rotation.z = Math.PI / 2; const h = o.cilindro(b * 1.07, a, .18, .18, z + .25, z + .35, 'metal', 10); h.rotation.z = Math.PI / 2; }
  perua ? o.placa(-.62, .62, 1.84, 2.09, (u, v) => z + 1.42 - (v - 1.84) * 1.7, .06, 'vidroApagado') : o.placa(-.62, .62, 1.33, 1.76, (u, v) => z + 1.53 - (v - 1.33) * .95, .06, 'vidroApagado'); o.placa(-.62, .62, -.98, -.45, (u, v) => z + 1.42 + (v + .42) * .85, .06, 'vidroApagado');
  for (const b of [-.83, .8]) { o.caixa(b, b + .03, -.3, .4, z + 1, z + 1.32, 'vidroApagado'); o.caixa(b, b + .03, .5, 1.2, z + 1, z + 1.32, 'vidroApagado'); if (perua) { o.caixa(b, b + .03, 1.28, 1.68, z + 1.03, z + 1.3, 'vidroApagado'); o.caixa(b * .8, b * .8 + .04, -.25, 1.6, z + 1.53, z + 1.57, 'preto'); } }
  for (const b of [-.72, .5]) { o.caixa(b, b + .22, 1.97, 2.03 + (perua ? .1 : 0), z + .8, z + .98, 'vermelho'); o.caixa(b, b + .22, -2.05 - (perua ? .07 : 0), -1.95, z + .62, z + .76, 'brancoLiso'); }
  o.caixa(-.24, .24, 1.99, 2.04 + (perua ? .1 : 0), z + .56, z + .68, 'brancoLiso'); o.caixa(-.8, .8, 1.97, 2.05, z + .3, z + .46, cor); o.caixa(-.6, .6, -2.06, -1.95, z + .3, z + .5, 'preto');
  o.caixa(-.98, -.84, -.62, -.42, z + .92, z + 1.05, cor); o.caixa(.84, .98, -.62, -.42, z + .92, z + 1.05, cor);
  const g = o.fecha(); g.position.y = chao - 619; g.rotation.order = 'YXZ'; g.rotation.x = rampa; return g;
}
function casaTia(m, tex) {
  const o = new Obra(m, 33.05, 26.75, 4, 'tia'), r = 5.03, F = tex.telha;
  const z = u => u < r ? 625.52 + .304 * u : 627.05 - .276 * (u - r);
  const A = .62, B = 9.62, S = .3, N = 8.5, oit = (a, b) => [[a, z(a) - .14], [r, z(r) - .14], [b, z(b) - .14]], p = 3.55, q = N - 1.45, piso = 622.25;
  o.parede('u', S, A, B, 621, oit(A, B), 'branco', [[1.6, 2.6, 623, 624], [6.5, 7.5, 623, 624]]); o.janela('u', S, 1.6, 2.6, 623, 624, { fora: -1 }); o.janela('u', S, 6.5, 7.5, 623, 624, { fora: -1 });
  o.parede('v', B - .16, S, N, 621, z(B) - .14, 'branco', [[1.4, 2.5, 623, 624.1], [3.3, 4.1, 622.25, 624.3], [5.6, 6.2, 623.4, 624.1]]);
  o.janela('v', B - .1, 1.4, 2.5, 623, 624.1, { venez: true }); o.porta('v', B - .16, 3.3, 4.1, 622.25, 624.3); o.janela('v', B - .1, 5.6, 6.2, 623.4, 624.1);
  // fachada norte com varandinha recuada no canto
  o.parede('u', N - .16, p, B, 621, [[p, z(p) - .14], [r, z(r) - .14], [B, z(B) - .14]], 'branco', [[4.5, 5.75, 623, 624.25], [7.2, 8.1, 623.05, 624.2]]);
  o.janela('u', N - .12, 4.5, 5.75, 623, 624.25, { nx: 4 }); o.janela('u', N - .12, 7.2, 8.1, 623.05, 624.2, { nx: 3 });
  o.parede('u', N - .16, A, p, 624.5, [[A, z(A) - .14], [p, z(p) - .14]], 'branco'); o.parede('v', A, q, N, 624.5, z(A) - .14, 'branco');
  o.parede('v', p - .16, q, N, 621, 625, 'pedra'); o.parede('u', q, A, p, 621, 625.6, 'branco');
  o.placa(A, p, q, N, () => 624.52, .04, 'branco');
  o.porta('u', q + .14, 1.05, 2, piso + .02, 624.35); for (const [a, h] of [[2.35, .15], [2.95, -.05]]) { o.caixa(a, a + .18, q + .15, q + .2, 623 + h, 624.2 + h, 'vidro'); o.caixa(a - .05, a, q + .15, q + .24, 622.95 + h, 624.25 + h, 'porta'); o.caixa(a + .18, a + .23, q + .15, q + .24, 622.95 + h, 624.25 + h, 'porta'); }
  o.parede('v', A, S, q + .16, 621, z(A) - .14, 'branco', [[4.7, 6, 622.95, 624.3], [1.4, 2.6, 622.95, 624.3]]);
  o.janela('v', A - .02, 4.7, 6, 622.95, 624.3, { venez: true, fora: -1 }); o.janela('v', A, 1.4, 2.6, 622.95, 624.3, { fora: -1 }); for (const a of [.78, 2.65]) for (let h = 622.95; h < 624.28; h += .09) o.caixa(A - .06, A - .02, a, a + .58, h, h + .06, 'porta');
  o.caixa(A - .03, B + .03, N, N + .04, z(A) - .32, z(A) - .25, 'forro'); o.caixa(p, B, N, N + .03, 621.4, 621.95, 'amarelo');
  // telhado de telha de concreto
  const T1 = 10.02, V1 = 9.28;
  o.placa(0, r, 0, V1, z, .13, 'forro'); o.placa(r, T1, 0, V1, z, .13, 'forro');
  o.telhado(0, r + .02, 0, V1, u => z(u) + .06, 'v', .3, .045, F, .42); o.telhado(r - .02, T1, 0, V1, u => z(u) + .06, 'v', .3, .045, F, .42);
  for (let i = 0; i < 24; i++) { const k = o.cilindro(r, .2 + i * .385, .13, .15, z(r) + .02, z(r) + .42, tex.telha2, 8); k.rotation.x = Math.PI / 2; }
  // deque da entrada: guarda-corpo de madeira e muro da luz
  o.caixa(-1.15, p, N - .02, N + .5, 621, piso, 'vinho'); o.caixa(-1.15, A + .1, q - .2, N, 621.4, piso, 'vinho'); o.caixa(-1.15, p, q, N + .5, piso, piso + .03, tex.piso);
  for (const a of [-1.05, .3, 1.7, 3.1]) o.caixa(a, a + .1, N + .36, N + .46, 621.6, 623.2, 'madeira'); for (const h of [622.62, 623.12]) o.caixa(-1.05, 3.2, N + .37, N + .45, h, h + .11, 'madeira');
  o.caixa(3.1, 3.2, N - .1, N + .46, 623.12, 623.23, 'madeira');
  o.caixa(-1.6, -1.35, 6.6, N + .5, 620.8, 623.15, 'vinho'); o.placa(-1.72, -1.23, 6.5, N + .6, () => 623.24, .09, 'bloco'); o.caixa(-1.64, -1.6, 7.3, 8.3, 622, 622.75, 'preto');
  return o.fecha();
}
function garagem(m, tex) {
  const o = new Obra(m, 43.07, 26.75, 4, 'garagem'), H = 5.1, L = 8.75, b = 624.66, t = 624.95, u0 = -.55;
  const s = new THREE.Shape([[0, 0], [H, 0], [H, L], [0, L]].map(p => new THREE.Vector2(...p))), f = new THREE.Path([[H - 1.05, 1.5], [H - 1.05, 4.6], [H - .2, 4.6], [H - .2, 1.5]].map(p => new THREE.Vector2(...p))); s.holes.push(f);
  const g = new THREE.ExtrudeGeometry(s, { depth: t - b, bevelEnabled: false }), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i), z = p.getZ(i), [x, y] = o.mundo(u, v); p.setXYZ(i, u, b - 619 + z, -v); uv.setXY(i, (x - 24) / 51, (y - 24) / 54); }
  g.computeVertexNormals(); o.add(g, tex.laje);
  for (let i = 0; i < 9; i++) o.caixa(.2 + i * .5, .34 + i * .5, 4.7, L - .1, b - .04, b, 'concretoClaro'); for (let i = 0; i < 9; i++) o.caixa(.36 + i * .5, .68 + i * .5, 4.7, L - .1, b - .015, b, 'bloco');
  o.caixa(0, H, L - .16, L, b - .28, b, 'concreto'); o.caixa(H - .16, H, 0, L, b - .28, b, 'concreto'); o.caixa(0, H, 4.62, 4.78, b - .28, b, 'concreto');
  for (const [u, v] of [[H - .2, L - .2], [H - .2, 4.6], [.02, L - .2], [.02, 4.6]]) o.caixa(u, u + .2, v, v + .2, 621.3, b, 'concreto');
  o.caixa(0, H, 0, .15, 621.5, b, 'concreto'); o.caixa(H - .16, H, 4.8, L - .2, 621.8, 623.35, 'tijolo'); o.caixa(H - .16, H, .15, 1.5, 621.8, b, 'bloco');
  // escada para a laje
  for (let i = 0; i < 12; i++) o.caixa(H - 1, H - .2, 4.55 - (i + 1) * .27, 4.55 - i * .27, i < 2 ? 622.1 : 622.05 + i * .2, 622.4 + i * .213, 'concretoClaro');
  // geladeira, estante, tanque e vasos
  o.caixa(.12, .8, 6.6, 7.3, 622.1, 623.85, 'creme'); o.caixa(.12, .84, 7.6, 8.3, 622.1, 623, 'creme'); o.bola(.45, 7.95, 623.2, .22, 'vinho', .7);
  for (let i = 0; i < 3; i++) o.caixa(1.2, 3.4, .2, .55, 622.75 + i * .5, 622.79 + i * .5, 'madeira'); for (let i = 0; i < 11; i++) { const u = 1.25 + (i % 4) * .52, h = 622.79 + (i % 3) * .5; o.caixa(u, u + .38, .22, .5, h, h + .32, ['madeiraClara', 'azul', 'creme', 'vermelho'][i % 4]); }
  o.caixa(2.2, 3.6, 3.2, 3.9, 622.1, 622.3, 'palha');
  // o gato na escada, como na foto
  const c = [H - .6, 4.55 - 5.5 * .27, 622.4 + 5 * .213]; o.bola(c[0], c[1], c[2] + .1, .13, 'preto', .75, 1.5); o.bola(c[0] - .2, c[1], c[2] + .16, .085, 'preto'); o.bola(c[0] - .25, c[1], c[2] + .14, .05, 'brancoLiso'); o.bola(c[0] + .02, c[1] + .06, c[2] + .07, .08, 'brancoLiso', .6, 1.2);
  for (const d of [-.04, .04]) { const k = o.cilindro(c[0] - .2, c[1] + d, .035, .002, c[2] + .21, c[2] + .29, 'preto', 4); }
  return o.fecha();
}
function galpao(m, tex) {
  const o = new Obra(m, 61.75, 40.62, 3.2, 'galpao'); o.apagada = true; const W = 6.3, L = 3.45, z = (u, v) => 626.12 - .125 * v;
  const a0 = .25, a1 = 5.85, b0 = .22, b1 = 3.0, t = v => z(0, v) - .12;
  o.parede('u', b1 - .16, a0, a1, 622.7, t(b1) - .22, 'bloco', [[4.1, 4.95, 623.3, 625.2], [1.5, 2.4, 624.1, 624.95]]);
  o.porta('u', b1 - .16, 4.1, 4.95, 623.3, 625.2, 'escuro'); o.janela('u', b1 - .12, 1.5, 2.4, 624.1, 624.95, { nx: 1, ny: 4, quadro: 'ferro' });
  { const k = o.caixa(0, .8, 0, .05, 623.3, 625.15, 'madeiraVelha'); k.position.set(4.12 + .2, k.position.y, -(b1 + .38)); k.rotation.y = -1.05; }
  o.parede('v', a1 - .16, b0, b1, 622.7, [[b0, t(b0)], [b1, t(b1)]], 'bloco', [[1.2, 2, 624.25, 625]]); o.janela('v', a1 - .12, 1.2, 2, 624.25, 625, { nx: 1, ny: 4, quadro: 'ferro' });
  o.parede('v', a0, b0, b1, 622.7, [[b0, t(b0)], [b1, t(b1)]], 'bloco'); o.parede('u', b0, a0, a1, 622.7, t(b0), 'bloco');
  for (let i = 0; i < 6; i++) o.caixa(.3 + i * 1.1, .38 + i * 1.1, .1, L - .15, 625.55, 625.62, 'madeira');
  o.placa(0, W, 0, L, z, .03, 'madeiraVelha'); o.telhado(0, W, 0, L, (u, v) => z(u, v) + .04, 'u', .2, .03, tex.telha);
  o.caixa(1.3, 2.6, b1 + .02, b1 + .2, 623.85, 624, 'tijolo'); o.bola(1.6, b1 + .12, 624.12, .13, 'vinho');
  return o.fecha();
}
function carvao(m, tex) {
  const o = new Obra(m, 68.9, 40.85, 1.5, 'carvao'), z = 623.47, H = 3.05;
  o.caixa(0, H, -.18, 0, 623, 625.05, 'tijolo'); o.caixa(H - .02, H + .12, 0, 3.1, 623, 626.2, 'amarelo');
  // casinha de tijolos
  o.caixa(1.85, 1.95, .1, 1.05, z, z + .85, 'tijolo'); o.caixa(1.85, 2.3, 1.0, 1.1, z, z + .85, 'cinza'); o.caixa(1.95, 3, .1, .18, z, z + .85, 'tijolo'); o.caixa(2.9, 3, .1, 1.1, z, z + .85, 'tijolo'); o.caixa(1.95, 2.9, .15, .9, z, z + .06, 'escuro');
  o.placa(1.7, 3.03, .02, 1.3, (u, v) => z + 1.02 - .1 * v, .03, 'madeira'); o.telhado(1.68, 3.05, 0, 1.32, (u, v) => z + 1.06 - .1 * v, 'u', .18, .03, m.madeiraVelha);
  // grades
  const G = (e, p, a0, a1, h = 1.85) => { for (let a = a0; a <= a1 + .01; a += (a1 - a0) / Math.max(1, Math.round((a1 - a0) / 1.1))) o.peca(e, a - .03, a + .03, p - .03, p + .03, z, z + h, 'ferrugem'); for (const q of [.05, h / 2, h]) o.peca(e, a0, a1, p - .02, p + .02, z + q - .02, z + q + .02, 'ferrugem'); for (let a = a0; a < a1; a += .1) o.peca(e, a, a + .012, p, p + .012, z, z + h, 'tela'); for (let q = .15; q < h; q += .15) o.peca(e, a0, a1, p, p + .012, z + q, z + q + .012, 'tela'); };
  G('v', .05, 0, 1.3); G('v', .05, 2.2, 2.9); G('u', 2.95, 0, 1.75);
  o.placa(1.75, H, 1.7, 3.15, () => 625, .03, 'madeiraVelha'); o.telhado(1.7, H, 1.65, 3.2, () => 625.04, 'u', .2, .03, tex.telha);
  o.cilindro(.85, 1.6, .62, .62, 625.36, 625.42, 'creme', 28); o.caixa(.8, .9, 0, 2.95, 625.3, 625.36, 'ferrugem');
  // degraus para o pátio de cima
  for (let i = 0; i < 4; i++) o.caixa(-.62, -.02, -.7 + i * .3 - .3, -.4 + i * .3 - .3, 623, 624.35 - i * .24, 'concretoClaro');
  o.cilindro(.5, 2.3, .13, .15, z, z + .09, 'azul', 14);
  return o.fecha();
}
function casinhaTio(m, tex) {
  const o = new Obra(m, 62.3, 29.2, 1.2, 'tio'); o.apagada = true; const rv = 3.2, z = (u, v) => 627.72 - (v > rv ? .2 : .235) * Math.abs(v - rv), b = 623.9;
  const W0 = .1, W1 = 4.75, S = .55, N = 5.55, T = v => z(0, v) - .1;
  o.parede('u', N - .16, W0, W1, b, T(N), 'cinza', [[1.95, 2.75, 624.3, 626.35], [.35, .65, 625.85, 626.3]]);
  o.porta('u', N - .16, 1.95, 2.75, 624.3, 625.3, 'madeiraVelha'); o.janela('u', N - .1, 1.95, 2.75, 625.35, 626.35, { nx: 1, ny: 4, quadro: 'madeiraVelha' }); o.janela('u', N - .1, .35, .65, 625.85, 626.3, { nx: 1, ny: 2, quadro: 'madeiraVelha' });
  o.parede('u', S, W0, W1, b, T(S), 'cinza', [[2.6, 3.5, 625.3, 626.2]]); o.janela('u', S, 2.6, 3.5, 625.3, 626.2, { fora: -1, quadro: 'madeiraVelha' });
  for (const u of [W0, W1 - .16]) o.parede('v', u, S, N, b, [[S, T(S)], [rv, T(rv)], [N, T(N)]], 'cinza');
  // telhado que ficou e caibros à mostra
  const c0 = .55, cN = 1.5, C1 = 5.0;
  o.placa(c0, C1, -.1, rv, z, .04, 'madeiraVelha'); o.placa(cN, C1, rv, 6.15, z, .04, 'madeiraVelha');
  o.telhado(c0, C1, -.12, rv + .03, (u, v) => z(u, v) + .05, 'u', .2, .032, tex.telha); o.telhado(cN, C1, rv - .03, 6.2, (u, v) => z(u, v) + .05, 'u', .2, .032, tex.telha);
  for (const [v, a] of [[.2, -1.1], [.95, -1.2], [1.75, -1.0], [2.5, -.8], [3.2, -.95], [3.65, -1], [4.5, -1.35], [5.3, -.9]]) o.viga([a, v, z(0, v) - .05 - R() * .06], [2, v + entre(-.05, .05), z(0, v) - .05], .085, 'madeiraVelha');
  o.viga([-1.6, 6.1, z(0, 6.1) - .05], [2, 6.1, z(0, 6.1) - .03], .15, 'azulado'); for (const u of [-.5, .1, .8]) { o.viga([u, .1, z(0, .1) - .02], [u, rv, z(0, rv) - .02], .05, 'madeira'); o.viga([u, rv, z(0, rv) - .02], [u + .05, 6, z(0, 6) - .02], .05, 'madeira'); }
  o.placa(.15, 1.45, rv + .3, 5.9, (u, v) => z(u, v) - .12, .03, 'madeiraVelha');
  // alicerce de tijolos da parte sem telhado
  const q = 624.55; o.caixa(-6.4, .1, 5.05, 5.22, b - .3, q, 'tijolo'); o.caixa(-6.4, -6.23, .35, 5.1, b - .5, q, 'tijolo'); o.caixa(-6.4, -5.2, .35, .52, b - .5, q, 'tijolo');
  o.bola(-5.2, 3.1, 624.15, .95, 'palha', .5, 1.1); o.bola(-5.2, 1.3, 624.1, .6, 'palha', .45);
  for (let i = 0; i < 16; i++) { const u = entre(-3.4, -1), v = entre(3.9, 4.9), a = entre(0, 6); o.viga([u, v, 624.2], [u + .5 * Math.cos(a), v + .3 * Math.sin(a), 624.3 + R() * .2], .05, i % 3 ? 'madeiraVelha' : 'brancoLiso'); }
  // tanque de lavar roupa
  o.caixa(5.0, 5.7, 5.0, 5.5, 624.6, 624.95, 'concreto'); o.caixa(5.02, 5.2, 5.05, 5.45, 623.9, 624.6, 'tijolo'); o.caixa(5.5, 5.68, 5.05, 5.45, 623.9, 624.6, 'tijolo');
  o.caixa(1.85, 2.85, N, N + .35, b, 624.3, 'concretoClaro');
  return o.fecha();
}
// canteiro entre a caixa-d'água e o galpão: cantos noroeste, nordeste, sudeste e sudoeste
const JARDIM = [[62.05, 46.7], [63.15, 46.7], [64.3, 44.1], [62.7, 43.95]];
const noJardim = (a, b) => [0, 1].map(k => (JARDIM[0][k] * (1 - a) + JARDIM[1][k] * a) * (1 - b) + (JARDIM[3][k] * (1 - a) + JARDIM[2][k] * a) * b);
const CALCADA = [[64.35, 43.7], [64.17, 44.53], [67.66, 44.75], [67.19, 45.59], [67.73, 50.17], [68.67, 50.23], [67.88, 45.88], [68.88, 44.47], [68.8, 43.63]];
const acaso = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
// pinta no chão a calçada de cimento da casa da Vó ao galpão e a terra do canteiro
function pintaChao(t) {
  const im = t.image, w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), sx = w / 51, sy = h / 54, X = x => (x - 24) * sx, Y = y => (78 - y) * sy; g.drawImage(im, 0, 0, w, h);
  const area = (pts, cor, borda, dentro) => {
    g.save(); g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.closePath(); g.fillStyle = cor; g.fill(); g.clip(); dentro();
    g.strokeStyle = borda; g.lineWidth = .1 * sx; g.stroke(); g.restore();
  };
  const pintas = (n, x0, x1, y0, y1, r, cores) => { for (let i = 0; i < n; i++) { g.fillStyle = cores[i % cores.length]; g.beginPath(); g.arc(X(x0 + (x1 - x0) * acaso(i)), Y(y0 + (y1 - y0) * acaso(i + 900)), r * (.4 + acaso(i + 1800)) * sx, 0, 7); g.fill(); } };
  area(JARDIM, '#5b3b2a', 'rgba(40,22,14,.5)', () => pintas(260, 62, 64.4, 43.9, 46.8, .05, ['#4a2e20', '#6e4a35', '#7d5a42']));
  area(CALCADA, '#bcb7ac', 'rgba(70,64,56,.45)', () => {
    pintas(70, 64.1, 68.9, 43.6, 50.3, .3, ['rgba(90,84,74,.07)', 'rgba(255,255,255,.09)']); pintas(900, 64.1, 68.9, 43.6, 50.3, .018, ['rgba(80,74,66,.22)', 'rgba(255,255,255,.2)']);
    g.strokeStyle = 'rgba(80,73,64,.6)'; g.lineWidth = Math.max(1, .03 * sx); g.beginPath();
    for (let y = 45.6; y < 50.2; y += .95) { g.moveTo(X(67), Y(y)); g.lineTo(X(69), Y(y)); }
    for (let x = 65.2; x < 67.8; x += 1.1) { g.moveTo(X(x), Y(43.6)); g.lineTo(X(x), Y(45)); }
    g.stroke();
  });
  t.image = c; t.needsUpdate = true;
}
function objetos(m, tex, solo) {
  const o = new Obra(m, 52, 48, 0, 'objetos'), P = (x, y) => [x - 52, y - 48];
  // caixa-d'água na estrutura metálica
  { const [u, v] = P(62.3, 47.2); const b = (solo(62.3, 47.2) ?? 623.1) - .25, t = 624.82, e = .5, K = [[-e, -e], [e, -e], [e, e], [-e, e]];
    K.forEach(([p, q], i) => { const [r, s] = K[(i + 1) % 4], z1 = b + .4, z2 = (b + t) / 2 + .1; o.caixa(u + p - .04, u + p + .04, v + q - .04, v + q + .04, b, t, 'metal'); for (const z of [z2, t - .04]) o.viga([u + p, v + q, z], [u + r, v + s, z], .055, 'metal'); o.viga([u + p, v + q, z1], [u + r, v + s, z2], .035, 'metal'); o.viga([u + p, v + q, z2], [u + r, v + s, t - .06], .035, 'metal'); });
    o.caixa(u - .6, u + .6, v - .6, v + .6, t, 624.9, 'metal'); o.cilindro(u, v, .52, .6, 624.9, 625.8, 'azul', 28); o.cilindro(u, v, .64, .5, 625.8, 625.98, 'azulClaro', 28); o.cilindro(u, v, .12, .12, 625.98, 626.04, 'azul'); o.viga([u - .7, v + .4, 625.9], [u - .2, v + .1, 625.7], .06, 'brancoLiso'); }
  // jardim de flores e suculentas
  {
    const chao = (x, y) => solo(x, y) ?? 623.35;
    const petala = (u, v, z, a, inc, comp, larg, mat) => { const k = o.add(new THREE.OctahedronGeometry(1, 0), mat); k.scale.set(larg, larg * .45, comp); k.rotation.set(-inc, a, 0, 'YXZ'); k.position.set(u + Math.sin(a) * Math.cos(inc) * comp, z - 619 + Math.sin(inc) * comp, -v + Math.cos(a) * Math.cos(inc) * comp); };
    for (let j = 0; j < 8; j++) for (let i = 0; i < 5; i++) {
      const n = j * 5 + i, [x, y] = noJardim(.12 + .19 * i + .08 * (acaso(n) - .5), .08 + .12 * j + .05 * (acaso(n + 50) - .5)), [u, v] = P(x, y), z = chao(x, y);
      if ((i + j) % 2) { // suculenta em roseta
        const r = .075 + .045 * acaso(n + 100), mat = 'suculenta' + (1 + Math.floor(acaso(n + 150) * 3));
        for (const [q, inc, f] of [[8, .25, 1], [6, .75, .75], [3, 1.2, .5]]) for (let k = 0; k < q; k++) petala(u, v, z + .04, k * 6.283 / q + inc, inc, r * f, r * .42 * f, mat);
      } else { // moita com flores
        const alt = .22 + .2 * acaso(n + 200), mat = 'flor' + (1 + Math.floor(acaso(n + 250) * 4));
        for (let k = 0; k < 7; k++) petala(u, v, z, k * .9, .6 + .3 * (k % 2), alt * .5, .05, 'folhagem');
        for (let f = 0; f < 3; f++) { const a = f * 2.1 + n, fu = u + Math.cos(a) * .1, fv = v + Math.sin(a) * .1, fz = z + alt + .06 * f; o.viga([u, v, z], [fu, fv, fz], .014, 'folhagem'); for (let k = 0; k < 5; k++) petala(fu, fv, fz, k * 1.257, .3, .042, .032, mat); petala(fu, fv, fz + .012, 0, 1.57, .016, .024, mat === 'flor2' ? 'brancoLiso' : 'flor2'); }
      }
    }
    // pedras da borda
    for (let l = 0; l < 4; l++) { const [p, q] = [JARDIM[l], JARDIM[(l + 1) % 4]], n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / .2); for (let i = 0; i < n; i++) { const x = p[0] + (q[0] - p[0]) * i / n, y = p[1] + (q[1] - p[1]) * i / n, [u, v] = P(x, y), k = o.add(new THREE.IcosahedronGeometry(.085 + .03 * acaso(l * 40 + i), 0), i % 3 ? 'concretoClaro' : 'cinza'); k.position.set(u, chao(x, y) - 619 + .03, -v); k.rotation.set(i, l + i * 2, 0); } }
    // sombrite esticado em quatro estacas
    const alt = (a, b) => 624.98 + .2 * b - .12 * Math.sin(a * Math.PI) * Math.sin(b * Math.PI), g = new THREE.PlaneGeometry(1, 1, 8, 8), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = p.getX(i) + .5, b = .5 - p.getY(i), [u, v] = P(...noJardim(a, b)); p.setXYZ(i, u, alt(a, b) - 619, -v); } g.computeVertexNormals(); o.add(g, 'sombrite');
    const Q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => { const [x, y] = noJardim(a, b), [u, v] = P(x, y); o.cilindro(u, v, .03, .03, chao(x, y) - .2, alt(a, b) + .03, 'madeira', 8); return [u, v, alt(a, b)]; }); Q.forEach((q, i) => o.viga(q, Q[(i + 1) % 4], .022, 'preto'));
  }
  // armário deitado e sarrafos
  { const [u, v] = P(65.35, 49.02); o.caixa(u - 1.48, u + 1.48, v - .32, v + .32, 622.7, 623.12, 'madeiraClara'); o.caixa(u - 1.44, u - .8, v - .28, v + .28, 623.12, 623.13, 'madeira'); for (let i = 0; i < 6; i++) o.viga([u + .1 + i * .15, v - .5, 622.86], [u + .5 + (i % 3) * .3 - i * .05, v - 1.05, 622.92], .05, 'madeiraClara'); }
  // pórtico do portão da Vó
  { const q = new Obra(m, 66.92, 70.42, 3.6, ''); q.placa(0, 3.28, 0, 1.15, (u, v) => 622.02 - .2 * Math.abs(v - .55), .05, 'forroClaro'); q.telhado(0, 3.28, 0, .56, (u, v) => 622.06 - .2 * Math.abs(v - .55), 'u', .2, .028, tex.telha); q.telhado(0, 3.28, .54, 1.15, (u, v) => 622.06 - .2 * Math.abs(v - .55), 'u', .2, .028, tex.telha);
    q.caixa(.02, .3, .3, .62, 619.2, 621.95, 'salmao'); q.caixa(2.98, 3.26, .3, .62, 619.2, 621.95, 'salmao'); for (let u = .34; u < 2.96; u += .13) q.caixa(u, u + .025, .44, .465, 619.6, 621.5, 'ferro'); for (const h of [619.75, 620.6, 621.45]) q.caixa(.3, 2.98, .43, .475, h, h + .05, 'ferro'); q.g.updateMatrix(); for (const k of [...q.g.children]) { k.updateMatrix(); k.applyMatrix4(q.g.matrix); o.g.add(k); } }
  // poste da rua e medidor
  { const [u, v] = P(31.0, 34.3); o.cilindro(u, v, .17, .1, 620.8, 628.4, 'concretoClaro', 10); o.caixa(u - .5, u + .5, v - .04, v + .04, 627.7, 627.8, 'madeiraVelha'); o.viga([u, v, 627.4], [u - 1.3, v - .1, 627.75], .06, 'metal'); o.caixa(u - 1.65, u - 1.15, v - .2, v, 627.68, 627.78, 'metal'); o.caixa(u - 1.6, u - 1.2, v - .18, v - .02, 627.64, 627.68, 'lampada'); }
  // lâmpadas das casas
  for (const [x, y, z] of [[65.9, 65.0, 623.6], [45.6, 33.4, 624.5], [35.2, 35.1, 624.42]]) { const [u, v] = P(x, y); o.bola(u, v, z, .08, 'lampada'); }
  const pronto = o.fecha(); pronto.children.forEach(k => { if (k.material === m.sombrite) k.castShadow = false; }); // a tela deixa passar luz
  return pronto;
}
function muros(m, solo) {
  const o = new Obra(m, 52, 48, 0, 'muros'), G = new THREE.Group(); G.name = 'muros';
  // muro entre dois pontos com base e topo por trecho
  const muro = (a, b, z0a, z0b, ta, tb, esp, mat) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), q = new Obra(m, a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, ''); const s = q.parede('u', -esp / 2, 0, L, Math.min(z0a, z0b), [[0, ta], [L, tb]], mat, [], esp); q.g.updateMatrix(); s.updateMatrix(); s.applyMatrix4(q.g.matrix); o.g.add(s); return q; };
  const grade = (a, b, za, zb, h, passo = .14, mat = 'ferro') => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), q = new Obra(m, a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, ''); const n = Math.round(L / passo); for (let i = 0; i <= n; i++) { const u = i * L / n, z = za + (zb - za) * i / n; q.caixa(u - .012, u + .012, -.012, .012, z, z + h, mat); } for (const k of [.08, h - .1]) q.viga([0, 0, za + k], [L, 0, zb + k], .035, mat); q.g.updateMatrix(); for (const k of [...q.g.children]) { k.updateMatrix(); k.applyMatrix4(q.g.matrix); o.g.add(k); } };
  const S = [31.94, 26.06], SE = [72.72, 28.58], sul = f => [S[0] + (SE[0] - S[0]) * f, S[1] + (SE[1] - S[1]) * f];
  muro(sul(.4), sul(1), 622.5, 623, 625.95, 626.35, .16, 'tijolo'); muro(sul(0), sul(.4), 621, 622, 624.6, 624.6, .16, 'vizinho');
  const N0 = [31.21, 38.06], N1 = [52.06, 39.38], N2 = [61.78, 40.55], mid = [43, 38.81];
  muro(N0, mid, 620.6, 621, 622.7, 622.95, .16, 'vizinho'); muro(mid, N1, 621, 621.8, 622.95, 623.6, .16, 'vizinho'); muro(N1, N2, 621.8, 622.4, 624.15, 624.95, .14, 'concreto');
  const W1 = [61.2, 50.2], W2 = [60.26, 66.17], W3 = [60.01, 70.5];
  muro(N2, W1, 622.2, 622, 624.4, 624.1, .14, 'tijolo'); muro(W1, W2, 620, 620, 621.5, 621.15, .12, 'tijolo'); muro(W2, W3, 619.4, 618.9, 620.82, 620.72, .14, 'tijolo'); grade(W2, W3, 620.82, 620.72, .95);
  const F0 = [60.01, 70.5], F1 = [66.55, 70.95]; muro(F0, F1, 618.8, 618.8, 620.6, 620.6, .16, 'tijolo'); grade(F0, F1, 620.6, 620.6, .9);
  muro([66.52, 70.9], [66.76, 66.6], 619, 619.5, 620.58, 620.68, .12, 'tijolo');
  // lado leste: mureta salmão da entrada, depois a parede do vizinho
  const E0 = [70.2, 70.4], E1 = [70.98, 58.4], E2 = [72.0, 40.95]; muro(E0, E1, 619, 620.4, 620.35, 621.95, .14, 'salmao'); grade(E0, E1, 620.35, 621.95, 1.05);
  for (let i = 0; i <= 6; i++) { const f = i / 6, x = E0[0] + (E1[0] - E0[0]) * f - .12, y = E0[1] + (E1[1] - E0[1]) * f, h = 620.35 + 1.6 * f; o.caixa(x - 52 - .13, x - 52 + .13, y - 48 - .13, y - 48 + .13, 619, h + .12, 'creme'); }
  muro(E1, E2, 620.6, 622.6, 625.0, 625.0, .16, 'amarelo'); muro(E2, SE, 623, 624, 625.6, 625.8, .14, 'concreto');
  // portão e mureta da rua da Tia
  muro([31.9, 26.8], [31.45, 33.1], 621, 621, 622.75, 622.55, .14, 'vinho'); grade([31.36, 35.7], [31.22, 38.0], 621.05, 621.0, 1.75, .13);
  G.add(o.fecha()); return G;
}

// ---------- plantas ----------
export function plantas(z0, leve) {
  const g = new THREE.Group(); g.name = 'plantas'; const Fo = [], Tr = [];
  const cor = new THREE.Color(), HSL = {};
  const folha = (x, y, z, r, c, v = .1) => { cor.set(c).getHSL(HSL); cor.setHSL(HSL.h + entre(-.018, .018), HSL.s, THREE.MathUtils.clamp(HSL.l + entre(-v, v), .05, .9)); Fo.push([x, y, z, r, cor.getHex()]); };
  const copa = (x, y, zc, rx, rz, n, cs, t = .2) => { n = Math.round(n * (leve ? .7 : 1.5)); if (leve) t *= 1.3; const bl = []; for (let i = 0; i < 8; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * .55; bl.push([x + Math.cos(a) * d * rx, y + Math.sin(a) * d * rx, zc + entre(-.35, .4) * rz, entre(.42, .62)]); } bl.push([x, y, zc + rz * .1, .72]);
    for (let i = 0; i < n; i++) { const b = bl[i % bl.length], w = entre(-1, 1), a = R() * 6.28, q = Math.sqrt(1 - w * w), k = b[3] * entre(.82, 1.05), pz = b[2] + w * k * rz; const claro = (pz - zc) / rz; folha(b[0] + Math.cos(a) * q * k * rx, b[1] + Math.sin(a) * q * k * rx, pz, t * entre(.55, 1), cs[Math.floor(R() * cs.length)], .05 + .03 * claro); } };
  const tronco = (x, y, za, zb, r, inc = 0) => Tr.push([x, y, za, x + inc, y + inc * .4, zb, r]);
  const arv = (x, y, h, r, n, cs, t, saia = .32) => { const z = z0(x, y); tronco(x, y, z - .3, z + h * .62, .05 * h * .55 + .04); for (let i = 0; i < 4; i++) { const a = i * 1.7; Tr.push([x, y, z + h * .35, x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55, z + h * .68, .03 * h * .5 + .02]); } copa(x, y, z + h * (saia + 1) / 2, r, h * (1 - saia) / 2, n, cs, t); };
  const V1 = ['#5f9a2e', '#7fb63a', '#4b8327', '#9cc648'], V2 = ['#3f6f2c', '#507f34', '#345f27'], V3 = ['#5b7750', '#6c8960', '#48634a'];
  arv(69.4, 38.9, 7.9, 3.7, 2500, V1, .27, .34); arv(70.7, 35.2, 5.6, 2.0, 700, V3, .22); arv(68.7, 31.5, 4.1, 1.9, 800, ['#6b8a2f', '#86a03a', '#4e7429', '#b0a53a'], .2, .2);
  arv(49.8, 28.4, 5.4, 2.35, 1200, ['#6f9c2e', '#86b03a', '#557f28'], .22, .22); arv(56.9, 38.95, 2.9, 1.75, 700, V1, .19, .15); arv(69.4, 49.6, 3.7, 1.75, 800, V2, .19, .12);
  arv(65.1, 47, 1.45, .72, 170, ['#8fbf3a', '#a5cf4b'], .13, .1); arv(64.55, 45.35, 2.0, .8, 200, V2, .14, .1); arv(71.1, 45.5, 2.4, .85, 240, ['#4f9a35', '#66b244'], .16, .2);
  arv(65.65, 69.35, 2.7, .75, 260, V2, .13, .25); arv(62, 67.8, 1.3, .6, 150, ['#5d8a4d', '#48743c'], .11, .1); for (let i = 0; i < 34; i++) folha(62 + entre(-.5, .5), 67.8 + entre(-.5, .5), z0(62, 67.8) + entre(.5, 1.35), .055, '#c39be0');
  arv(54, 29.9, 1.35, 1.5, 420, V2, .17, -.1); arv(53.4, 31.6, .9, .8, 120, V2, .14, -.1);
  // chuva-de-ouro da calçada da Tia
  { const x = 30.25, y = 32.7, z = z0(x, y); tronco(x, y, z - .2, z + 2.6, .12, .2); for (let i = 0; i < 5; i++) { const a = i * 1.3; Tr.push([x + .15, y, z + 1.7, x + Math.cos(a) * 1.3, y + Math.sin(a) * 1.5, z + 3.2, .05]); } copa(x, y, z + 3.3, 2.05, 1.35, 520, ['#6d9a35', '#5a862c'], .17); copa(x, y, z + 3.2, 2.2, 1.45, 900, ['#f7c71d', '#ffda3d', '#eeb010'], .13); for (let i = 0; i < 240; i++) { const a = R() * 6.28, d = 2.4 * Math.sqrt(R()), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, h = px < 31.8 ? z0(px, py) : null; if (h) folha(px, py, h + .02, .045, '#f7c71d'); } }
  // arbusto seco
  { const x = 48.15, y = 34.35, z = z0(x, y) || 622.8; for (let i = 0; i < 16; i++) { const a = R() * 6.28, d = entre(.5, 1.2); Tr.push([x, y, z, x + Math.cos(a) * d, y + Math.sin(a) * d, z + entre(1.1, 2.3), .035]); } for (let i = 0; i < 110; i++) { const a = R() * 6.28, d = entre(.4, 1.25); folha(x + Math.cos(a) * d, y + Math.sin(a) * d, z + entre(1, 2.35), .09, '#a3a866'); } }
  // vegetação no alicerce do Tio, parreira e moitas
  for (const [x, y, r, h, n, c] of [[59.4, 31.6, 1.2, 1.05, 300, V2], [58.4, 30.3, .9, .7, 150, V1], [60.4, 30.6, .9, .9, 160, V2], [57.9, 35.35, .6, .75, 110, V2], [48.3, 37.2, 1.3, .4, 150, V2], [61.75, 46.2, .5, 2.0, 220, V1], [61.8, 48.3, .4, 1.6, 130, V1], [71.2, 32.4, 1.0, .9, 160, V2], [70.6, 29.9, .9, 1.0, 160, V3], [50.9, 38.7, .7, .3, 60, V1], [63.2, 40.1, .8, .3, 70, V1], [32.4, 28.5, .5, .9, 110, V2], [32.2, 31, .5, .8, 100, ['#6d2f3d', '#54303c', '#3f6f2c']]]) copa(x, y, (z0(x, y) || 624) + h * .45, r, h * .6, n, c, .12);
  // folhas compridas
  const Lo = []; const leque = (x, y, n, h, c, ab = .8) => { const z = z0(x, y) || 622; for (let i = 0; i < n; i++) Lo.push([x + entre(-.15, .15), y + entre(-.15, .15), z, R() * 6.28, entre(.25, ab), h * entre(.7, 1.1), c[i % c.length]]); };
  for (let i = 0; i < 9; i++) leque(42.3 + i * .33, 38.05 + entre(-.25, .25), 9, 1.25, ['#3f8a2f', '#57a53b', '#2f7328']); for (const [x, y] of [[60.45, 70.0], [60.9, 69.6], [60.5, 69.3], [61.05, 70.1]]) leque(x, y, 16, .75, ['#c9c84a', '#a9b83a', '#dcd768'], 1.1);
  leque(56.9, 34, 14, .8, ['#4f9a35']); for (const [x, y, c] of [[70.0, 69.9, '#3f7d2f'], [70.1, 68.8, '#4c8a35'], [70.35, 66.7, '#4c8a35'], [70.45, 65, '#3f7d2f'], [70.62, 62.9, '#a5263a'], [70.6, 60.6, '#4c8a35']]) leque(x, y, 12, .8, [c, c, '#5a9a3c']); for (let i = 0; i < 26; i++) folha(70.1 + entre(-.25, .25), entre(65.8, 70), 620.9 + entre(0, .7), .06, '#cf2440');
  // malhas
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3();
  const uT = { value: 0 }, matF = new THREE.MeshStandardMaterial({ roughness: .95, flatShading: true });
  matF.onBeforeCompile = h => { h.uniforms.uT = uT; h.vertexShader = 'uniform float uT;\n' + h.vertexShader.replace('#include <project_vertex>', '#ifdef USE_INSTANCING\n float hh=max(0.,instanceMatrix[3].y-3.)*.012; transformed+=(inverse(mat3(instanceMatrix))*vec3(sin(uT*1.1+instanceMatrix[3].x*.7)*hh,0.,cos(uT*.9+instanceMatrix[3].z*.8)*hh));\n#endif\n#include <project_vertex>'); };
  const F = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), matF, Fo.length); Fo.forEach(([x, y, z, r, c], i) => { q.setFromEuler(e.set(R() * 6, R() * 6, R() * 6)); m4.compose(V(x, y, z), q, s.set(r, r * entre(.55, .85), r)); F.setMatrixAt(i, m4); F.setColorAt(i, cor.setHex(c)); }); F.castShadow = F.receiveShadow = true;
  const T = new THREE.InstancedMesh(new THREE.CylinderGeometry(.6, 1, 1, 7), M({ color: '#6b5240' }), Tr.length), up = new THREE.Vector3(0, 1, 0); Tr.forEach(([x, y, z, a, b, c, r], i) => { const p = V(x, y, z), k = V(a, b, c), d = k.clone().sub(p), L = d.length(); q.setFromUnitVectors(up, d.normalize()); m4.compose(p.add(k).multiplyScalar(.5), q, s.set(r, L, r)); T.setMatrixAt(i, m4); }); T.castShadow = true;
  const lg = new THREE.PlaneGeometry(.12, 1, 2, 5), lp = lg.attributes.position; for (let i = 0; i < lp.count; i++) { const t = lp.getY(i) + .5; lp.setXYZ(i, lp.getX(i) * (1 - Math.pow(Math.abs(t * 2 - .9), 2) * .75), t * (1 - .25 * t), t * t * .45 + Math.abs(lp.getX(i)) * .5); } lg.computeVertexNormals();
  const L = new THREE.InstancedMesh(lg, M({ side: 2 }), Lo.length); Lo.forEach(([x, y, z, a, inc, h, c], i) => { q.setFromEuler(e.set(inc, a, 0, 'YXZ')); m4.compose(V(x, y, z), q, s.set(h, h, h)); L.setMatrixAt(i, m4); L.setColorAt(i, cor.set(c)); }); L.castShadow = L.receiveShadow = true;
  g.add(F, T, L); g.userData = { uT, folhas: F, outros: [L, T] }; return g;
}
export function grama(t, leve) {
  if (leve) t = t.filter((_, i) => Math.floor(i / 3) % 2 === 0); // no celular, metade dos tufos
  const n = t.length / 3, g = new THREE.BufferGeometry(), p = []; for (const [a, dx] of [[0, -.035], [2.1, .03], [4.2, .0]]) { const c = Math.cos(a) * .022, s = Math.sin(a) * .022; p.push(dx - c, 0, -s, dx + c, 0, s, dx + s * 1.6, .16, c * 1.6); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  const k = new THREE.InstancedMesh(g, M({ side: 2 }), n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const h = entre(.7, 1.6); q.setFromAxisAngle(up, R() * 6.28); m4.compose(V(t[i * 3] / 100, t[i * 3 + 1] / 100, 600 + t[i * 3 + 2] / 100), q, s.set(1.2, h, 1.2)); k.setMatrixAt(i, m4); k.setColorAt(i, c.setHSL(entre(.24, .3), .5, entre(.3, .44))); }
  k.receiveShadow = true; k.name = 'grama'; return k;
}

// ---------- terreno ----------
const LATERAL = { FL: 'tijolo', VB: 'concreto', CP: 'concreto', DR: 'salmao', BG: 'tijolo', TF: 'vinho', SL: 'concreto', Wside: 'concretoClaro', Nside: 'concretoClaro' };
export function terreno(zonas, mats, matChao) {
  const g = new THREE.Group(), base = 616.2; g.name = 'terreno'; const P = [], U = [], I = [], lados = {}; let n0 = 0;
  for (const z of zonas) {
    const n = z.z.length; for (let i = 0; i < n; i++) { const x = z.p[2 * i], y = z.p[2 * i + 1]; P.push(x - 52, z.z[i] - 619, 48 - y); U.push((x - 24) / 51, (y - 24) / 54); }
    for (const t of z.t) I.push(t + n0); n0 += n; let s = 0;
    z.borda.forEach((a, k) => { const b = z.borda[(k + 1) % z.borda.length], ext = z.ext[k], nome = ext ? 'terra' : LATERAL[z.zona] || 'vizinho', L = lados[nome] ||= { p: [], u: [], i: [] }, q = L.p.length / 3, xa = z.p[2 * a], ya = z.p[2 * a + 1], xb = z.p[2 * b], yb = z.p[2 * b + 1], d = Math.hypot(xb - xa, yb - ya), fa = ext ? base : z.z[a] - 2.2, fb = ext ? base : z.z[b] - 2.2;
      L.p.push(xa - 52, z.z[a] - 619, 48 - ya, xb - 52, z.z[b] - 619, 48 - yb, xa - 52, fa - 619, 48 - ya, xb - 52, fb - 619, 48 - yb); const w = ext ? xa * .8 + ya : s, w2 = ext ? xb * .8 + yb : s + d; ext ? L.u.push(w, 9, w2, 9, w, 9 - (z.z[a] - fa), w2, 9 - (z.z[b] - fb)) : L.u.push(w, z.z[a] - 600, w2, z.z[b] - 600, w, fa - 600, w2, fb - 600); L.i.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); s += d; });
  }
  const mk = (p, u, i, m) => { const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); e.setIndex(i); e.computeVertexNormals(); const k = new THREE.Mesh(e, m); k.receiveShadow = k.castShadow = true; return k; };
  const chao = mk(P, U, I, matChao); chao.name = 'chao'; g.add(chao); for (const [k, l] of Object.entries(lados)) { const w = mk(l.p, l.u, l.i, mats[k]); w.name = 'lado-' + k; g.add(w); } return g;
}

export function monta(dados, zonas, tTelha, tChao, leve) {
  const mats = criaMateriais(); tTelha.colorSpace = tChao.colorSpace = THREE.SRGBColorSpace; tTelha.anisotropy = tChao.anisotropy = 8;
  const lajota = tijolos(['#b4513b', '#bf5c43', '#a84834', '#c4684e'], '#d9b7a0', .33, .33);
  const tex = { telha: M({ map: tTelha, color: '#ffffff', side: 2, roughness: .95 }), telha2: M({ color: '#8f8c86' }), laje: M({ map: tTelha, side: 2 }), lajota: M({ map: lajota }), piso: M({ map: reboco('#d9bc90') }) };
  tex.telha.color.setScalar(1.45); tex.laje.color.setScalar(1.5);
  const S = dados.solo, z0 = (x, y) => { const i = Math.floor((x - S.x0) / S.d), j = Math.floor((y - S.y0) / S.d); const v = i < 0 || j < 0 || i >= S.nx || j >= S.ny ? null : S.z[j * S.nx + i]; return v === null ? null : 600 + v / 100; };
  pintaChao(tChao);
  const matChao = M({ map: tChao, roughness: .96 });
  const casas = [casaVo(mats, tex), galpao(mats, tex), carvao(mats, tex), casinhaTio(mats, tex), garagem(mats, tex), casaTia(mats, tex)];
  const cao = [cachorro(mats, 69.95, 42.6, 623.47, 1.5, 1.15), cachorro(mats, 67.05, 51.05, 621.72, 215, 1.25)];
  const extras = [carro(mats), objetos(mats, tex, z0), muros(mats, z0)];
  const pl = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(dados.plinto.map(([x, y]) => new THREE.Vector2(x - 52, y - 48))), { depth: .55, bevelEnabled: true, bevelSize: .12, bevelThickness: .08, bevelSegments: 2 }), mats.plinto); pl.rotation.x = -Math.PI / 2; pl.position.y = 616.2 - .63 - 619; pl.castShadow = pl.receiveShadow = true;
  return { mats, tex, z0, matChao, tampa: casas[0].userData.tampa, casas, extras, cao, plinto: pl, terreno: terreno(zonas, mats, matChao), plantas: plantas(z0, leve), grama: grama(dados.tufos, leve) };
}
