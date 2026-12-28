// Tour, câmera, medidas, luz e botões.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { monta, V, inverso } from './cena.js';
import { desenhaMapa, CORES } from './mapa.js';

const $ = i => document.getElementById(i);
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const leve = matchMedia('(pointer:coarse)').matches; // celular ou tablet: menos folhas e texturas menores
const n1 = v => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// ---------- carga dos arquivos com progresso ----------
let recebidos = 0;
async function baixa(nome, tipo) {
  const r = await fetch(nome); if (!r.ok) throw new Error(nome + ' ' + r.status);
  const partes = [], l = r.body.getReader();
  for (;;) { const { done, value } = await l.read(); if (done) break; partes.push(value); recebidos += value.length; $('quanto').textContent = n1(recebidos / 1048576) + ' MB'; $('barra').style.width = Math.min(100, recebidos / 17600) + '%'; }
  const b = new Blob(partes); if (tipo === 'json') return JSON.parse(await b.text());
  const im = new Image(); im.src = URL.createObjectURL(b); await im.decode();
  let fonte = im; if (leve) { fonte = document.createElement('canvas'); fonte.width = Math.round(im.naturalWidth * .62); fonte.height = Math.round(im.naturalHeight * .62); fonte.getContext('2d').drawImage(im, 0, 0, fonte.width, fonte.height); URL.revokeObjectURL(im.src); }
  const t = new THREE.Texture(fonte); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = leve ? 4 : 8; t.needsUpdate = true; return t;
}

// ---------- paradas do tour ----------
// alvo [x,y,z]; de = direção de onde se olha (graus a partir do norte); alt = altura do olhar; d = distância
const PARADAS = [
  { id: 'inicio', nome: 'O terreno', titulo: 'Um terreno em L, de rua a rua', texto: 'Começa numa rua, atravessa o quintal, vira a esquina e termina na outra. Do portão da Vó até o canto mais alto são uns 5 metros e meio de subida.', alvo: [53.5, 47, 620], de: 322, alt: 40, d: 136, giro: 9, lote: true, chips: d => [[n1(d.areaLote) + ' m²', 'área do lote'], [n1(d.perimetro) + ' m', 'de contorno']] },
  { id: 'vo', nome: 'Casa da Vó', titulo: 'Casa da Vó', texto: 'O jardim da frente, a varandinha no canto e o piso vermelho que leva até a garagem coberta. O carro ficou estacionado onde o drone o encontrou.', alvo: [65.6, 62, 621.6], de: 20, alt: 27, d: 43, giro: -16, obra: 'vo', cotas: [[0, 1, 1.2, 621.9, 621.9], [4, 5, 1.6, 624.6, 624.6]] },
  { id: 'garagemvo', nome: 'Garagem da Vó', titulo: 'Garagem da Vó', texto: 'Ela passa por trás da casa inteira e vira lavanderia e sala de almoço. O telhado se levanta para mostrar: procure a árvore de Natal, as toalhas no varal, a gata na mesa e o cachorro perto da mureta.', alvo: [66.1, 52.4, 622.5], de: 180, alt: 46, d: 28, giro: -20, obra: 'garagemvo', rotulo: 'os lados maiores', cotas: [[3, 4, .5, 624.75, 624.65], [4, 5, .2, 624.7, 624.7]] },
  { id: 'galpao', nome: 'Quintal e galpão', pino: 'Galpão', titulo: 'Quintal e galpão', texto: "Uma calçada de cimento liga a casa da Vó ao galpão de tijolo à vista. Entre ele e a caixa-d'água, na estrutura metálica, fica o jardim de flores e suculentas, protegido por um sombrite.", alvo: [66.4, 45, 623.4], de: 338, alt: 41, d: 33, giro: 14, obra: 'galpao', cotas: [[0, 1, .9, 626.2, 626.2], [1, 2, .5, 626.4, 626.4]] },
  { id: 'carvao', nome: 'Casa do Carvão', titulo: 'Casa do Carvão', texto: 'O cercado de grade ao pé da árvore grande, com a casinha de tijolos encostada no muro e a mesa redonda guardada em cima.', alvo: [70.3, 42.3, 623.9], de: 334, alt: 27, d: 17, giro: 10, obra: 'carvao', cotas: [[3, 0, .0, 625.6, 625.6], [0, 1, .15, 625.6, 625.6]] },
  { id: 'arvore', nome: 'Árvore grande', titulo: 'A árvore grande', texto: 'É o ponto mais alto da maquete: a copa passa de 7 metros acima do chão. Embaixo dela o caminho dobra e liga as duas partes do terreno.', alvo: [66, 37, 625.8], de: 266, alt: 25, d: 50, giro: 18, extra: [{ a: [69.4, 38.9, 624.1], b: [69.4, 38.9, 632.1], t: '≈ 8 m' }], chips: () => [['≈ 8 m', 'de altura'], ['≈ 7,5 m', 'de copa']] },
  { id: 'tio', nome: 'Casa do Tio', titulo: 'Casa do Tio', texto: 'Uma parte ainda tem telhado; na outra ficaram os caibros à mostra e o alicerce de tijolos, onde o mato tomou conta.', alvo: [61.6, 32.4, 624.8], de: 342, alt: 30, d: 37, giro: -14, obra: 'tio', cotas: [[0, 1, 1.2, 625.2, 627.4], [3, 0, .5, 625.0, 625.0]] },
  { id: 'garagem', nome: 'Garagem da Tia', titulo: 'Garagem da Tia', texto: 'Coberta por uma laje, com a escada no fundo que sobe até ela. Repare no gato na escada: ele estava lá mesmo.', alvo: [45.6, 30.6, 623.35], de: 351, alt: 4.6, d: 22, giro: -7, obra: 'garagem', cotas: [[0, 1, .4, 625.3, 625.3], [1, 2, .5, 625.4, 625.4]] },
  { id: 'tia', nome: 'Casa da Tia', titulo: 'Casa da Tia', texto: 'A casa branca de frente para a outra rua, com a chuva-de-ouro florida na calçada.', alvo: [36.4, 32, 622.9], de: 322, alt: 20, d: 42, giro: 14, obra: 'tia', cotas: [[5, 0, .9, 625.9, 625.9], [0, 1, .9, 625.6, 625.6]] },
  { id: 'fim', nome: 'Tudo junto', titulo: 'Tudo medido', texto: 'As medidas vieram do desenho no Civil 3D; as alturas e o relevo, das 87 fotos do drone. Agora explore: arraste para girar, use a régua ou troque a luz para ver a noite chegar.', alvo: [52, 48.5, 620], de: 338, alt: 60, d: 132, giro: 10, lote: true, chips: d => [[n1(d.areaLote) + ' m²', 'área do lote'], [n1(d.construido) + ' m²', 'de construções']] },
];
const ALTLOTE = [623.7, 624.2, 624.7, 625.5, 622.2, 622.8, 626.8];

let R, cena, cam, ctl, comp, passes, mundo, dados, sol, ceu, lamp = [], nuvens, petalas;
const est = { i: 0, fase: 'para', t: 0, toca: !calmo, livre: false, medidas: true, nomes: true, regua: false, sup: 'maquete', luz: 'dia', mini: true, abre: false, ab: 0, ativo: true, intro: calmo ? 1 : 0 };

function fundo(c1, c2, estrelas) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'), d = g.createLinearGradient(0, 0, 0, 512);
  d.addColorStop(0, c1); d.addColorStop(1, c2); g.fillStyle = d; g.fillRect(0, 0, 512, 512);
  if (estrelas) for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${.2 + Math.random() * .6})`; g.fillRect(Math.random() * 512, Math.random() * 300, 1, 1); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const LUZ = {
  dia: { fundo: () => fundo('#4aa3dc', '#c3e6f4'), sol: '#fff0d8', i: 3.1, az: 306, el: 45, ceu: '#dcebff', chao: '#c89c7c', h: 1.55, jan: 0, lamp: 0, gar: 9, exp: .9 },
  tarde: { fundo: () => fundo('#5b7fb8', '#ffb67a'), sol: '#ff9a4d', i: 3.6, az: 284, el: 17, ceu: '#b7b8e6', chao: '#c06a48', h: .95, jan: .55, lamp: 5, exp: .95 },
  noite: { fundo: () => fundo('#0b1534', '#2c3f74', true), sol: '#8fb0ff', i: .75, az: 230, el: 48, ceu: '#4a62a8', chao: '#2a2436', h: .75, jan: 1.5, lamp: 26, exp: 1.05 },
};
function acende(q) {
  const l = LUZ[est.luz = q], a = l.az * Math.PI / 180, e = l.el * Math.PI / 180;
  cena.background?.dispose?.(); cena.background = l.fundo(); sol.color.set(l.sol); sol.intensity = l.i;
  sol.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).multiplyScalar(90).add(sol.target.position);
  ceu.color.set(l.ceu); ceu.groundColor.set(l.chao); ceu.intensity = l.h; mundo.mats.vidro.emissiveIntensity = l.jan; mundo.mats.lampada.emissiveIntensity = l.lamp ? 3 : 0;
  lamp.forEach((p, i) => p.intensity = i === 2 ? Math.max(l.lamp, l.gar || 0) : i === 0 ? Math.max(l.lamp * .7, (l.gar || 0) * .8) : l.lamp); R.toneMappingExposure = l.exp; nuvens.children.forEach(n => n.children.forEach(k => k.material.color.set(q === 'noite' ? '#53659c' : q === 'tarde' ? '#ffd9bd' : '#ffffff')));
  R.shadowMap.needsUpdate = true; document.documentElement.dataset.luz = q;
}

// ---------- superfícies: maquete e uso do solo ----------
let tChao, tUso; const originais = new Map();
function pintaUso() {
  const S = 40, c = document.createElement('canvas'); c.width = 51 * S; c.height = 54 * S; const g = c.getContext('2d'); g.fillStyle = '#d9d2c4'; g.fillRect(0, 0, c.width, c.height);
  for (const u of [...dados.uso].reverse()) { g.fillStyle = CORES[u.id]; for (const p of u.pol) { g.beginPath(); for (const an of p) { an.forEach(([x, y], i) => i ? g.lineTo((x - 24) * S, (78 - y) * S) : g.moveTo((x - 24) * S, (78 - y) * S)); g.closePath(); } g.fill('evenodd'); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function superficie(q) {
  est.sup = q; const m = mundo, mapa = q === 'uso'; m.matChao.map = q === 'maquete' ? tChao : (tUso ||= pintaUso()); m.matChao.needsUpdate = true;
  m.grama.visible = q === 'maquete'; m.extras[0].visible = q === 'maquete'; m.extras[1].visible = !mapa; if (petalas) petalas.visible = q === 'maquete';
  const cor = mundo.corUso ||= { casa: new THREE.MeshStandardMaterial({ color: CORES.construcoes, roughness: .9, side: 2 }), arv: new THREE.MeshStandardMaterial({ color: CORES.arvores, roughness: .95, flatShading: true }), muro: new THREE.MeshStandardMaterial({ color: '#efe9dd', roughness: .95 }) };
  const troca = (raiz, mat) => raiz.traverse(k => { if (!k.isMesh) return; if (!originais.has(k)) originais.set(k, { m: k.material, c: k.instanceColor }); const o = originais.get(k); k.material = mapa ? mat : o.m; if (k.isInstancedMesh) k.instanceColor = mapa ? null : o.c; });
  m.casas.forEach(c => troca(c, cor.casa)); troca(m.extras[2], cor.muro); troca(m.plantas, cor.arv); R.shadowMap.needsUpdate = true;
  $('nota-uso').hidden = !mapa; ondeCao();
}

// ---------- câmera ----------
const alvo = new THREE.Vector3(), tmp = new THREE.Vector3();
function pose(p, k) { // k de 0 a 1 dentro da parada
  const lado = cam.aspect < 1.25 ? Math.pow(1.25 / cam.aspect, p.lote ? .8 : .5) : 1;
  return { alvo: V(...p.alvo), az: p.de + p.giro * (k - .5), el: p.alt, d: p.d * lado };
}
const poe = q => { const a = q.az * Math.PI / 180, e = q.el * Math.PI / 180; cam.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).multiplyScalar(q.d).add(q.alvo); cam.lookAt(q.alvo); alvo.copy(q.alvo); };
const suave = t => t * t * t * (t * (6 * t - 15) + 10), mist = (a, b, t) => a + (b - a) * t;
let deOnde = null; const DUR = i => i === 0 || i === PARADAS.length - 1 ? 11 : 9.5, VIAGEM = 3.6;
function atual() { tmp.copy(cam.position).sub(alvo); const d = tmp.length(); return { alvo: alvo.clone(), az: Math.atan2(tmp.x, -tmp.z) * 180 / Math.PI, el: Math.asin(tmp.y / d) * 180 / Math.PI, d }; }
function vai(i, toca = est.toca) {
  est.i = (i + PARADAS.length) % PARADAS.length; deOnde = atual(); est.fase = calmo ? 'para' : 'viaja'; est.t = est.k0 = 0; $('trilho').style.setProperty('--k', 0); est.livre = false; est.toca = toca; ctl.enabled = true; painel(); if (calmo) poe(pose(PARADAS[est.i], .5));
}
function passo(dt) {
  if (est.livre) { ctl.update(); alvo.copy(ctl.target); return; }
  const p = PARADAS[est.i]; est.t += dt;
  if (est.fase === 'viaja') {
    const t = Math.min(1, est.t / VIAGEM), s = suave(t), a = deOnde, b = pose(p, 0); let da = ((b.az - a.az + 540) % 360) - 180; const longe = a.alvo.distanceTo(b.alvo);
    poe({ alvo: a.alvo.clone().lerp(b.alvo, s), az: a.az + da * s, el: mist(a.el, b.el, s) + Math.sin(Math.PI * s) * Math.min(18, longe * .45), d: mist(a.d, b.d, s) + Math.sin(Math.PI * s) * longe * .55 });
    if (t >= 1) { est.fase = 'para'; est.t = 0; }
  } else if (!calmo) {
    const D = DUR(est.i), k = est.toca ? Math.min(1, est.t / D) : .5 - .5 * Math.cos(Math.PI * Math.min(est.k0 ?? 0, 1)); if (est.toca) { est.k0 = k; poe(pose(p, k)); $('trilho').style.setProperty('--k', k); if (k >= 1) est.i < PARADAS.length - 1 ? vai(est.i + 1) : pausa(); }
  }
  ctl.target.copy(alvo);
}
function pausa() { est.toca = false; botoes(); }

// o telhado da garagem da Vó se levanta e some, para ver por dentro
function telhadoGaragem(dt) {
  const naParada = !est.livre && est.fase === 'para' && PARADAS[est.i].id === 'garagemvo' && (!est.toca || est.k0 > .14);
  const meta = est.sup !== 'uso' && (est.abre || naParada) ? 1 : 0; if (est.ab === meta) return; const l = LUZ[est.luz];
  est.ab = calmo ? meta : meta > est.ab ? Math.min(1, est.ab + dt / 1.8) : Math.max(0, est.ab - dt / 1.2);
  const s = suave(est.ab), t = mundo.tampa; if (!l.lamp) lamp[0].intensity = (l.gar || 0) * .8 * (1 - s); // de dia, sem telhado, basta o sol
  t.position.y = 5 * s; t.visible = est.ab < 1; t.children.forEach(k => { k.castShadow = est.ab < .5; if (k.material.transparent) k.material.opacity = 1 - s; }); R.shadowMap.needsUpdate = true;
}

// ---------- medidas em 3D ----------
let grupoCotas, etiquetas = [], matCota;
function risco(a, b) { const d = b.clone().sub(a), L = d.length(), k = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, L, 6), matCota); k.position.copy(a).add(b).multiplyScalar(.5); k.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); k.renderOrder = 10; k.userData.fino = true; return k; }
function ponta(p) { const k = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), matCota); k.position.copy(p); k.renderOrder = 10; k.userData.bola = true; return k; }
function etiqueta(p, texto, classe = 'cota') { const e = document.createElement(classe === 'pino' ? 'button' : 'span'); e.className = classe; e.textContent = texto; $('etiquetas').append(e); etiquetas.push({ p, e, pino: classe === 'pino', w: e.offsetWidth, h: e.offsetHeight, dy: 0 }); return e; }
function cota(p, q, afasta, za, zb, texto) {
  const L = dist(p, q), n = [(q[1] - p[1]) / L * afasta, -(q[0] - p[0]) / L * afasta], a = V(p[0] + n[0], p[1] + n[1], za), b = V(q[0] + n[0], q[1] + n[1], zb);
  grupoCotas.add(risco(a, b), ponta(a), ponta(b)); etiqueta(a.clone().add(b).multiplyScalar(.5), texto || n1(L) + ' m');
}
function cotas() {
  grupoCotas.children.forEach(k => k.geometry.dispose()); grupoCotas.clear(); etiquetas = []; $('etiquetas').replaceChildren();
  const p = PARADAS[est.i], estreito = innerWidth < 560, geral = est.livre || (p.lote && !(estreito && p.id === 'fim'));
  if (geral && est.nomes && !est.regua) for (const q of PARADAS) if (q.obra) { const c = { vo: [63.8, 62, 626.6], garagemvo: [67.4, 52.6, 625.6], galpao: [63.6, 43, 627.4], carvao: [72, 43.4, 628.2], tio: [63, 32.4, 629.4], garagem: [48, 29, 626.4], tia: [34.4, 31.6, 628.6] }[q.id], e = etiqueta(V(...c), q.pino || q.nome, 'pino'); e.onclick = () => vai(PARADAS.indexOf(q), false); }
  if (est.medidas) {
    if (estreito && est.livre) { /* no celular os nomes têm prioridade no passeio livre */ } else if (p.lote || est.livre) { if (estreito && p.id === 'inicio') return desenhaRegua(); const l = dados.lote; for (let i = 0; i < 7; i++) cota(l[i], l[i + 1], dados.horario ? -.75 : .75, ALTLOTE[i], ALTLOTE[(i + 1) % 7]); }
    else { if (p.cotas) { const o = dados.obras[p.obra]; const a = o.reduce((s, q, i) => { const r = o[(i + 1) % o.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0) > 0 ? 1 : -1; for (const [i, j, f, z1, z2] of p.cotas) cota(o[i], o[j], f * a, z1, z2); } for (const x of p.extra || []) { const a = V(...x.a), b = V(...x.b); grupoCotas.add(risco(a, b), ponta(a), ponta(b)); etiqueta(a.clone().add(b).multiplyScalar(.5), x.t); } }
  }
  desenhaRegua();
}
// régua
const pr = []; let alvos = [];
function desenhaRegua() {
  if (!est.regua) return; pr.forEach(p => grupoCotas.add(ponta(p)));
  if (pr.length === 2) { grupoCotas.add(risco(...pr)); const [a, b] = pr.map(inverso), h = Math.hypot(a.x - b.x, a.y - b.y), dz = b.z - a.z; etiqueta(pr[0].clone().add(pr[1]).multiplyScalar(.5), n1(h) + ' m' + (Math.abs(dz) > .15 ? `, ${dz > 0 ? 'sobe' : 'desce'} ${n1(Math.abs(dz))} m` : ''), 'cota regua'); }
  $('dica').textContent = pr.length === 1 ? 'Agora toque no segundo ponto.' : pr.length === 2 ? 'Toque de novo para medir outra distância.' : 'Toque em dois pontos da maquete para medir.';
}
const raio = new THREE.Raycaster(), rato = new THREE.Vector2(); let baixo = null;
function toque(e) {
  if (!est.regua || !baixo || Math.hypot(e.clientX - baixo.x, e.clientY - baixo.y) > 6) return; const r = R.domElement.getBoundingClientRect(); rato.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); raio.setFromCamera(rato, cam);
  const h = raio.intersectObjects(alvos, true)[0]; if (!h) return; if (pr.length === 2) pr.length = 0; pr.push(h.point.clone()); cotas();
}

// ---------- painel ----------
// o cachorro aparece na garagem da Vó nessa parada e no cercado dele nas outras
function ondeCao() { const g = !est.livre && PARADAS[est.i].id === 'garagemvo', v = est.sup !== 'uso'; mundo.cao[0].visible = v && !g; mundo.cao[1].visible = v && g; R.shadowMap.needsUpdate = true; }
function painel() {
  ondeCao();
  const p = PARADAS[est.i]; $('titulo').textContent = est.livre ? 'Passeio livre' : p.titulo; $('texto').textContent = est.livre ? `Arraste para girar e use dois dedos ou a roda do mouse para aproximar.${est.nomes ? ' Toque num nome para ir até a casa.' : ''}` : p.texto;
  let ch = est.livre ? [] : p.chips ? p.chips(dados) : []; if (!est.livre && p.obra) { const o = dados.obras[p.obra], [i, j] = p.cotas[0], k = p.cotas[1]; ch = [[n1(dados.areas[p.obra]) + ' m²', 'de área']]; if (k) ch.unshift([`${n1(dist(o[i], o[j]))} × ${n1(dist(o[k[0]], o[k[1]]))} m`, p.rotulo || 'os dois lados']); }
  $('chips').replaceChildren(...ch.map(([a, b]) => { const d = document.createElement('div'), s = document.createElement('strong'), t = document.createElement('span'); s.textContent = a; t.textContent = b; d.append(s, t); return d; }));
  document.querySelectorAll('#trilho button').forEach((b, i) => { b.setAttribute('aria-current', !est.livre && i === est.i); b.classList.toggle('feito', i < est.i); }); botoes(); if (est.intro >= 1) cotas();
}
function botoes() { const b = $('tocar'), t = est.toca && !est.livre; b.setAttribute('aria-label', t ? 'Pausar o tour' : 'Tocar o tour'); b.classList.toggle('tocando', t); $('rot-tocar').textContent = t ? 'Pausar' : est.livre ? 'Voltar ao tour' : 'Tocar'; }
function solta() { if (est.livre) return; est.livre = true; est.toca = false; ctl.target.copy(alvo); painel(); }

function tamanho() {
  const c = $('palco'), w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; cam.aspect = w / h; R.setSize(w, h, false); comp?.setSize(w, h);
  // em tela quase quadrada (tablet), a maquete sobe em vez de ir para o lado
  const largo = w > 760 || (w > h && h < 480), curto = $('cartao').classList.contains('curto'), sobra = Math.max(0, Math.min(1, (w / h - .85) / .6)), dx = largo && !curto ? -Math.min(190, w * .15) * sobra : 0, dy = largo ? (curto ? 0 : h * .12 * (1 - sobra)) : curto ? h * .04 : h * .17;
  cam.setViewOffset(w, h, dx, dy, w, h); cam.updateProjectionMatrix();
  passes?.forEach(p => { p.uniforms.px.value = 1 / (p.uniforms.v.value ? h : w); p.uniforms.foco.value = largo ? .5 : curto ? .54 : .66; }); if (!est.livre && est.fase === 'para') poe(pose(PARADAS[est.i], est.k0 ?? .5));
}

const BORRAO = { uniforms: { tDiffuse: { value: null }, px: { value: .001 }, v: { value: 0 }, foco: { value: .5 }, forca: { value: 3.2 } }, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D tDiffuse;uniform float px,v,foco,forca;varying vec2 q;void main(){float b=smoothstep(.17,.62,abs(q.y-foco))*forca;vec2 d=(v>.5?vec2(0.,px):vec2(px,0.))*b;vec4 s=texture2D(tDiffuse,q)*.2;s+=(texture2D(tDiffuse,q+d)+texture2D(tDiffuse,q-d))*.17;s+=(texture2D(tDiffuse,q+d*2.)+texture2D(tDiffuse,q-d*2.))*.12;s+=(texture2D(tDiffuse,q+d*3.)+texture2D(tDiffuse,q-d*3.))*.07;s+=(texture2D(tDiffuse,q+d*4.)+texture2D(tDiffuse,q-d*4.))*.04;gl_FragColor=s;}' };

async function inicia() {
  let zonas, tTelha; [dados, zonas, tChao, tTelha] = await Promise.all([baixa('dados.json', 'json'), baixa('terreno.json', 'json'), baixa('chao.jpg'), baixa('telhados.jpg')]);
  const area = l => Math.abs(l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
  dados.areas = Object.fromEntries(Object.entries(dados.obras).map(([k, l]) => [k, area(l)])); dados.perimetro = dados.lote.slice(1).reduce((s, p, i) => s + dist(p, dados.lote[i]), 0); dados.construido = dados.uso.find(u => u.id === 'construcoes').area;
  dados.horario = dados.lote.reduce((s, p, i, l) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) < 0;
  desenhaMapa(dados, $('folha'), $('legenda'));
  await new Promise(r => setTimeout(r, 20));

  const fraco = leve; R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(devicePixelRatio, fraco ? 1.6 : 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.toneMapping = THREE.NeutralToneMapping; $('palco').prepend(R.domElement);
  R.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); est.ativo = false; $('carga').classList.remove('foi'); $('carga').classList.add('erro'); $('recado').textContent = 'O aparelho ficou sem memória para a maquete. Toque aqui para abrir de novo.'; $('carga').onclick = () => location.reload(); });
  cena = new THREE.Scene(); cam = new THREE.PerspectiveCamera(28, 1, 1, 600); mundo = monta(dados, zonas, tTelha, tChao, leve); cena.add(mundo.terreno, mundo.plinto, ...mundo.casas, ...mundo.extras, ...mundo.cao, mundo.plantas, mundo.grama);
  sol = new THREE.DirectionalLight('#fff', 3); sol.target.position.set(1, 0, 0); sol.castShadow = true; sol.shadow.mapSize.setScalar(fraco ? 2048 : 4096); Object.assign(sol.shadow.camera, { left: -44, right: 44, top: 44, bottom: -44, near: 10, far: 190 }); sol.shadow.bias = -.0005; sol.shadow.normalBias = .035; sol.shadow.radius = 3; ceu = new THREE.HemisphereLight('#fff', '#aaa', 1); cena.add(sol, sol.target, ceu);
  for (const [x, y, z, r] of [[65.6, 52.6, 624.0, 8], [66.1, 66.2, 623.3, 9], [45.8, 33.6, 624.3, 10], [35, 36.2, 624.2, 9], [29.6, 34.2, 627.3, 15]]) { const l = new THREE.PointLight('#ffb765', 0, r, 1.6); l.position.copy(V(x, y, z)); cena.add(l); lamp.push(l); }
  const mesa = new THREE.Mesh(new THREE.CircleGeometry(170, 48), new THREE.ShadowMaterial({ opacity: .22 })); mesa.rotation.x = -Math.PI / 2; mesa.position.y = -3.52; mesa.receiveShadow = true; cena.add(mesa);
  nuvens = new THREE.Group(); const bola = new THREE.IcosahedronGeometry(1, 3); for (const [x, y, z, s] of [[92, 30, 634, 1.2], [88, 62, 637, .9], [60, 4, 635, 1.1], [24, 6, 636, .85], [14, 66, 632, 1], [40, 92, 635, .8]]) { const n = new THREE.Group(); for (const [a, b, c, r] of [[0, 0, 0, 2], [2, -.2, .3, 1.5], [-2, -.3, 0, 1.5], [.8, .9, 0, 1.4], [3.3, -.5, 0, .9], [-3.2, -.6, .2, .9]]) { const k = new THREE.Mesh(bola, new THREE.MeshStandardMaterial({ roughness: 1, emissive: '#ffffff', emissiveIntensity: .12 })); k.position.set(a, b, c); k.scale.set(r, r * .8, r); n.add(k); } n.position.copy(V(x, y, z)); n.scale.setScalar(s); n.userData.x = n.position.x; nuvens.add(n); } cena.add(nuvens);
  { const n = 36, g = new THREE.CircleGeometry(.05, 5), m = new THREE.MeshStandardMaterial({ color: '#ffcf24', side: 2 }); petalas = new THREE.InstancedMesh(g, m, n); petalas.userData.p = Array.from({ length: n }, () => [30.3 + (Math.random() - .5) * 4, 32.7 + (Math.random() - .5) * 4, Math.random()]); petalas.frustumCulled = false; if (!calmo) cena.add(petalas); }
  grupoCotas = new THREE.Group(); matCota = new THREE.MeshBasicMaterial({ color: '#ffd23a', depthTest: false, transparent: true, toneMapped: false }); cena.add(grupoCotas); alvos = [mundo.terreno, ...mundo.casas, ...mundo.extras];
  ctl = new OrbitControls(cam, R.domElement); Object.assign(ctl, { enableDamping: true, dampingFactor: .08, minDistance: 4, maxDistance: 340, maxPolarAngle: 1.5, zoomSpeed: .8 }); ctl.addEventListener('start', solta);
  R.domElement.addEventListener('wheel', solta, { passive: true }); R.domElement.addEventListener('pointerdown', e => baixo = { x: e.clientX, y: e.clientY }); R.domElement.addEventListener('pointerup', toque);
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: fraco ? 2 : 4 }); comp = new EffectComposer(R, rt); comp.addPass(new RenderPass(cena, cam)); passes = [0, 1].map(v => { const p = new ShaderPass(BORRAO); p.uniforms.v.value = v; comp.addPass(p); return p; }); comp.addPass(new OutputPass());
  acende('dia'); superficie('maquete'); poe(pose(PARADAS[0], 0)); new ResizeObserver(tamanho).observe($('palco')); tamanho(); poe(pose(PARADAS[0], 0)); ctl.target.copy(alvo); if (!calmo) sobe(0); painel(); $('carga').classList.add('foi'); document.body.classList.add('pronto');
  let ant = performance.now(), lento = 0, conta = 0; const laco = agora => { if (est.parado) return; requestAnimationFrame(laco); const dt = Math.min(.1, (agora - ant) / 1000); ant = agora; if (!est.ativo || document.hidden) return; quadro(dt, agora / 1000);
    if (est.intro >= 1 && ++conta < 240) { lento += dt > .045 ? 1 : 0; if (conta === 90 && lento > 60) { est.mini = false; $('op-mini').checked = false; R.setPixelRatio(1); comp.setPixelRatio(1); tamanho(); } } }; requestAnimationFrame(laco);
}
// as casas brotam da maquete na abertura
const volta = t => t <= 0 ? .001 : t >= 1 ? 1 : 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
function sobe(s) { const g = [mundo.extras[2], ...mundo.casas, mundo.extras[1], mundo.extras[0]]; g.forEach((k, i) => k.scale.y = volta((s - .3 - i * .17) / .9)); const a = volta((s - 1.6) / 1.2); mundo.plantas.scale.y = a; mundo.grama.scale.y = a; if (s >= 3) { est.intro = 1; } }
const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(), um = new THREE.Vector3(1, 1, 1);
function quadro(dt, s) {
  if (est.intro < 1) { est.ini ??= 0; est.ini += dt; sobe(est.ini); R.shadowMap.needsUpdate = true; if (est.intro >= 1) cotas(); }
  passo(dt); telhadoGaragem(dt); if (!calmo) { mundo.plantas.userData.uT.value = s; nuvens.children.forEach((n, i) => n.position.x = n.userData.x + Math.sin(s * .05 + i * 2) * 5); if (petalas.visible) { petalas.userData.p.forEach((p, i) => { p[2] = (p[2] + dt * .09) % 1; const h = 4.6 * (1 - p[2]); m4.compose(V(p[0] + Math.sin(s + i) * .25, p[1] + Math.cos(s * .8 + i) * .25, 621.35 + h), qt.setFromEuler(eu.set(s * 1.5 + i, s + i, 0)), um); petalas.setMatrixAt(i, m4); }); petalas.instanceMatrix.needsUpdate = true; } }
  const L = R.domElement.clientWidth, A = R.domElement.clientHeight, f = Math.tan(cam.fov * Math.PI / 360) * 2 / A;
  for (const k of grupoCotas.children) { const w = f * k.position.distanceTo(cam.position); if (k.userData.fino) k.scale.set(w * 1.7, 1, w * 1.7); else k.scale.setScalar(w * 4.2); }
  est.mini ? comp.render() : R.render(cena, cam);
  // posiciona as etiquetas; um nome que cairia sobre outra etiqueta sobe ou desce um pouco
  const postos = [];
  for (const q of [...etiquetas].sort((a, b) => a.pino - b.pino)) {
    tmp.copy(q.p).project(cam); const x = (tmp.x + 1) / 2 * L, y = (1 - tmp.y) / 2 * A, fora = tmp.z > 1 || Math.abs(tmp.x) > 1.05 || Math.abs(tmp.y) > 1.05; q.e.style.visibility = fora ? 'hidden' : ''; if (fora) continue;
    const bate = d => postos.some(o => Math.abs(o.x - x) < (o.w + q.w) / 2 + 2 && Math.abs(o.y - y - d) < (o.h + q.h) / 2 + 2);
    let d = 0; if (q.pino) { d = [0, -20, 20, -38, 38, -56, 56].find(t => !bate(t)); if (d === undefined) { q.e.style.visibility = 'hidden'; continue; } }
    q.dy += (d - q.dy) * (calmo || est.parado ? 1 : .12); postos.push({ x, y: y + d, w: q.w, h: q.h }); q.e.style.transform = `translate(${x.toFixed(1)}px,${(y + q.dy).toFixed(1)}px) translate(-50%,-50%)`;
  }
}

// ---------- botões e abas ----------
$('trilho').replaceChildren(...PARADAS.map((p, i) => { const b = document.createElement('button'); b.type = 'button'; b.title = p.nome; b.setAttribute('aria-label', `Parada ${i + 1}: ${p.nome}`); b.onclick = () => vai(i); return b; }));
$('tocar').onclick = () => { if (est.livre) return vai(est.i, true); if (est.toca) return pausa(); est.i === PARADAS.length - 1 && (est.k0 ?? 0) >= 1 ? vai(0, true) : (est.toca = true, est.fase === 'para' && (est.t = (est.k0 >= 1 ? 0 : est.k0 ?? 0) * DUR(est.i)), botoes()); };
$('ant').onclick = () => vai(est.i - 1); $('prox').onclick = () => vai(est.i + 1);
$('recolhe').onclick = () => { const c = $('cartao').classList.toggle('curto'); $('recolhe').setAttribute('aria-expanded', !c); if (R) tamanho(); };
$('op-nomes').onchange = e => { est.nomes = e.target.checked; painel(); };
$('op-medidas').onchange = e => { est.medidas = e.target.checked; cotas(); };
$('op-telhado').onchange = e => est.abre = e.target.checked;
$('op-mini').onchange = e => est.mini = e.target.checked;
$('op-regua').onchange = e => { est.regua = e.target.checked; pr.length = 0; $('dica').hidden = !est.regua; if (est.regua) solta(); R.domElement.style.cursor = est.regua ? 'crosshair' : ''; cotas(); };
document.querySelectorAll('[name=sup]').forEach(r => r.onchange = () => superficie(r.value)); document.querySelectorAll('[name=luz]').forEach(r => r.onchange = () => acende(r.value));
const aba = () => { const m = location.hash === '#mapa'; document.body.classList.toggle('no-mapa', m); $('vista-tour').hidden = m; $('vista-mapa').hidden = !m; est.ativo = !m; $('aba-tour').setAttribute('aria-current', m ? 'false' : 'page'); $('aba-mapa').setAttribute('aria-current', m ? 'page' : 'false'); if (m) scrollTo(0, 0); }; addEventListener('hashchange', aba); aba();
addEventListener('keydown', e => { if (!est.ativo || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || !R) return; if (e.key === 'ArrowRight') vai(est.i + 1); else if (e.key === 'ArrowLeft') vai(est.i - 1); else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('tocar').click(); } });
inicia().catch(e => { console.error(e); $('carga').classList.add('erro'); $('recado').textContent = 'Não deu para montar a maquete neste aparelho. O mapa do terreno continua disponível na outra aba.'; });
