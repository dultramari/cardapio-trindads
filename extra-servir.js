/* Veja a bebida ser servida: copo 3D ao vivo. Só é baixado quando o cliente toca no extra. */
import {criarCopo} from './copo3d.js';
const $ = i => document.getElementById(i), lim = (x, a, b) => Math.min(b, Math.max(a, x)), {acha, preco, calmo} = window.TR;
const SERVE = [['11','#195d44'],['18','#0f6670'],['25','#7a2140'],['19','#24346b'],['24','#a8421a'],['1','#3a1d10']];
const tela = $('tela-servir'), cena = $('cena'), cv = $('palco'), et = $('etiq'), beb = $('bebidas');
let S = null; try { S = criarCopo(cv); } catch (e){ console.warn('Sem 3D:', e && e.message); }
let i = 0, W = 0, H = 0, largo = false, raf = 0, ult = 0, cor = SERVE[0][1], tx = 0, tz = 0, med = [], nq = 0; const NQ = [2, 1.4, 1.05, .8], alvo = S && S.corFundo.clone();
const lista = () => SERVE.filter(s => acha(s[0])), nomes = it => { const w = it.name.replace(/Trindad.s\s*/i, '').replace(/ Curto$/, '').split(' '), m = Math.ceil(w.length / 2); return w.length < 2 ? w : [w.slice(0, m).join(' '), w.slice(m).join(' ')]; };
function letreiro(it, ja){ const n = nomes(it); largo ? S.nome(n, {topo: .16, larg: .56, alt: .42, cx: .345, ja}) : S.nome(n, {topo: Math.max(.10, 76 / H), larg: .92, alt: .24, ja}); }
function serve(ja){ const L = lista(); i = (i + L.length) % L.length; const [id, c] = L[i], it = acha(id), rec = RECEITAS[id]; cor = c; tela.style.background = c; et.classList.remove('on'); et.innerHTML = rec.camadas.map(x => `<span>${x[0]}</span>`).join('');
  beb.innerHTML = `<div class="bebida on"><p>${TR.esc(it.detail || it.desc)}</p><div class="acoes"><button type="button" class="bt" data-mais="${id}" ${it.esgotado ? 'disabled' : ''}>${it.esgotado ? 'Esgotado hoje' : 'Pôr na mesa, ' + preco(it)}</button></div></div>`;
  S.set(rec, {cheio: calmo, ja: true}); if (!calmo){ S.est.nivel = 0; S.encher(); } letreiro(it, ja); S.lay.tgiro += .9; clearTimeout(serve.t); serve.t = setTimeout(() => et.classList.add('on'), calmo ? 0 : 1700); acorda(); }
function mede(){ W = cena.clientWidth; H = cena.clientHeight; if (!W || !S) return; largo = W > 860; S.tamanho(W, H); largo ? S.lugar(.70, .845, .58, true) : S.lugar(.5, .70, .335, true); const it = lista()[i]; if (it) letreiro(acha(it[0]), true); }
function acorda(){ if (!raf && tela.open && !document.hidden){ ult = performance.now(); raf = requestAnimationFrame(q); } }
function q(t){ raf = 0; if (!tela.open || document.hidden) return; const dt = (t - ult) / 1000; ult = t; S.bal.ix = tx; S.bal.iz = tz; alvo.set(cor); S.corFundo.lerp(alvo, 1 - Math.exp(-Math.min(dt, .05) * 4.5));
  if (dt > .001 && dt < .5){ med.push(dt); if (med.length > 50){ const m = med.sort((a, b) => a - b)[25]; med = []; if (m > .026 && nq < 3){ nq++; if (NQ[nq] < S.dpr) S.qualidade(NQ[nq]); } } }
  S.passo(dt); S.desenha(); const e = S.etiquetas(), k = [...et.children], y = e.map(x => x.y); for (let j = 1; j < y.length; j++) y[j] = Math.min(y[j], y[j - 1] - 34); k.forEach((s, j) => { if (e[j]) s.style.transform = `translate(${Math.min(e[j].x + 5, W - (largo ? 215 : 96))}px,${y[j] - s.offsetHeight / 2}px)`; }); raf = requestAnimationFrame(q); }
if (S){
  const rampa = (v, a, b) => lim((v - a) / (b - a), 0, 1); S.lay.livre = (x, y) => (1 - rampa(x, largo ? .79 : .66, largo ? .83 : .74)) * (largo ? rampa(x, .60, .66) : rampa(y, .34, .42) * (1 - rampa(y, .66, .73)));
  const passa = d => { i += d; serve(); S.empurra(d * .8, .3); }; tela.querySelectorAll('[data-passa]').forEach(b => b.onclick = () => passa(+b.dataset.passa));
  let x0 = null; cena.addEventListener('pointerdown', e => { x0 = e.clientX; }); cena.addEventListener('pointerup', e => { if (x0 == null) return; const d = e.clientX - x0; x0 = null; Math.abs(d) > 44 ? passa(d < 0 ? 1 : -1) : S.empurra(.8, .5); }); tela.addEventListener('keydown', e => { if (e.key === 'ArrowRight') passa(1); if (e.key === 'ArrowLeft') passa(-1); });
  addEventListener('deviceorientation', e => { if (e.gamma == null || calmo) return; tx = lim(e.gamma / 90, -.22, .22); tz = lim((e.beta - 45) / 140, -.16, .16); }); document.addEventListener('visibilitychange', acorda); new ResizeObserver(() => { if (tela.open){ mede(); acorda(); } }).observe(cena);
}
export function abre(){ if (!S) return false; cena.classList.add('vivo'); mede(); S.fundo(cor); serve(true); document.fonts && document.fonts.load('italic 600 40px Gelasio').then(() => { const L = lista()[i]; L && letreiro(acha(L[0]), true); }); }
