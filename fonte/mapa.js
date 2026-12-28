// Mapa temático de uso do solo em SVG, com malha de 10 m, norte e escala.
export const CORES = { construcoes: '#c4472e', semteto: '#eba377', apoio: '#3b8fc9', pisos: '#c2bab0', arvores: '#2c7a3b', gramado: '#a8d068', solo: '#9a6544' };
const f1 = v => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const dentro = ([x, y], o) => { let r = false; o.forEach(([a, b], i) => { const [c, e] = o[(i + 1) % o.length]; if ((b > y) !== (e > y) && x < (c - a) * (y - b) / (e - b) + a) r = !r; }); return r; };
export function desenhaMapa(d, folha, legenda) {
  const X0 = 23, X1 = 79.5, Y0 = 21.5, Y1 = 79.5, S = 20, W = (X1 - X0) * S, H = (Y1 - Y0) * S, x = v => +((v - X0) * S).toFixed(1), y = v => +((Y1 - v) * S).toFixed(1);
  const cam = an => an.map(a => 'M' + a.map(([p, q]) => x(p) + ' ' + y(q)).join('L') + 'Z').join(''), lin = a => 'M' + a.map(([p, q]) => x(p) + ' ' + y(q)).join('L');
  let s = '';
  for (let e = 30; e < X1; e += 10) s += `<path class="malha" d="M${x(e)} 0V${H}"/>`;
  for (let n = 30; n < Y1; n += 10) s += `<path class="malha" d="M0 ${y(n)}H${W}"/>`;
  s += d.ruas.map(p => `<path class="rua" d="${cam(p)}"/>`).join('') + d.passeios.map(p => `<path class="passeio" d="${cam(p)}"/>`).join('');
  const uso = u => `<g class="uso" data-id="${u.id}" fill="${CORES[u.id]}">${u.pol.map(p => `<path d="${cam(p)}"/>`).join('')}</g>`;
  s += [...d.uso].reverse().filter(u => u.id !== 'construcoes').map(uso).join('');
  s += `<g class="curvas">${d.curvas.map(c => `<path class="${c.z % 1 ? '' : 'mestra'}" d="${lin(c.p)}"/>`).join('')}</g>`;
  s += d.uso.filter(u => u.id === 'construcoes').map(uso).join('');
  s += Object.values(d.obras).map(o => `<path class="obra" d="${cam([o])}"/>`).join('') + `<path class="lote" d="${cam([d.lote])}"/>`;
  // cotas das curvas cheias
  for (const c of d.curvas) if (c.z % 1 === 0) { let L = 0; const g = c.p.slice(1).map((q, i) => { const t = Math.hypot(q[0] - c.p[i][0], q[1] - c.p[i][1]); L += t; return t; }); if (L < 5) continue; for (const t of [.5, .35, .65, .2, .8, .1, .9]) { let a = L * t, i = 0; while (a > g[i]) a -= g[i++]; const p = c.p[i], q = c.p[i + 1], k = a / g[i], P = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; if (Object.values(d.obras).some(o => dentro(P, o))) continue; s += `<text class="cotacurva" x="${x(p[0] + (q[0] - p[0]) * k)}" y="${y(p[1] + (q[1] - p[1]) * k) + 5}">${c.z}</text>`; break; } }
  // lados do lote
  const l = d.lote, sent = d.horario ? 1 : -1; for (let i = 0; i < l.length - 1; i++) { const a = l[i], b = l[i + 1], D = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / D * sent, (b[0] - a[0]) / D * sent]; let g = Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180 / Math.PI; if (g > 90 || g < -90) g += 180; const mx = (a[0] + b[0]) / 2 + n[0] * .95, my = (a[1] + b[1]) / 2 + n[1] * .95; s += `<text class="lado" transform="translate(${x(mx)} ${y(my)}) rotate(${g.toFixed(1)})" dy="7">${f1(D)} m</text>`; }
  for (const [t, p, q, r] of [['Casa da Vó', 63.9, 60.4, -87], ['Garagem da Vó', 66.2, 52.4, -3], ['Galpão', 64.7, 42.2, -3], ['Carvão', 70.4, 42.2, -88], ['Casinha do Tio', 61.4, 32.0, 0], ['Garagem da Tia', 45.5, 31.2, -87], ['Casa da Tia', 37.8, 31.4, -4]]) s += `<text class="nome" transform="translate(${x(p)} ${y(q)}) rotate(${r})" dy="7">${t}</text>`;
  s += `<text class="nomerua" transform="translate(${x(64.8)} ${y(74.6)}) rotate(-3.5)">Rua</text><text class="nomerua" transform="translate(${x(27.3)} ${y(31.8)}) rotate(-93.5)"><tspan dy="7">Rua</tspan></text>`;
  s += `<g transform="translate(${x(29)} ${y(70)})"><path class="norte" d="M0-62L20 12L0 0Z"/><path class="norte claro" d="M0-62L-20 12L0 0Z"/><text class="n" y="-72">N</text></g>`;
  const ex = x(26), ey = y(57.6); s += `<g transform="translate(${ex} ${ey})"><path class="esc" d="M0 0H100V10H0Z"/><path class="esc claro" d="M100 0H200V10H100Z"/><text y="32">0</text><text x="100" y="32">5</text><text x="200" y="32">10 m</text></g>`;
  folha.setAttribute('viewBox', `0 0 ${W} ${H}`); folha.innerHTML = s;
  const mx = Math.max(...d.uso.map(u => u.area)), ord = [...d.uso].sort((a, b) => b.area - a.area);
  legenda.innerHTML = ord.map(u => `<li data-id="${u.id}" tabindex="0"><i style="background:${CORES[u.id]}"></i><b>${u.nome}</b><span>${f1(u.area)} m²</span><em>${f1(u.area / d.areaLote * 100)}%</em><u style="width:${u.area / mx * 100}%;background:${CORES[u.id]}"></u></li>`).join('');
  const foca = id => folha.querySelectorAll('.uso').forEach(g => g.classList.toggle('apaga', !!id && g.dataset.id !== id));
  legenda.querySelectorAll('li').forEach(li => { li.onmouseenter = li.onfocus = () => foca(li.dataset.id); li.onmouseleave = li.onblur = () => foca(null); });
}
