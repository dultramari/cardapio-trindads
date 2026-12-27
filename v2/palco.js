/* Abertura 3D guiada pela rolagem, copo ao vivo nos detalhes e a xícara de latte art. */
import {criarCopo} from './copo3d.js';
import {criarLeite, DESENHOS} from './leite.js';
const $ = i => document.getElementById(i), lim = (x, a, b) => Math.min(b, Math.max(a, x)), {acha, preco, calmo, avisa} = window.TR;

/* ordem de serviço: id do cardápio, cor da tela, nome em linhas */
const SERVE = [['11','#195d44',['Latte','Macchiato']],['18','#0f6670',['Orange','Coffee']],['25','#7a2140',['Pistache','Cloud']],['19','#24346b',['Espresso','Tônica']],['24','#a8421a',['Campfire','Mocha']],['1','#3a1d10',['Espresso']]];
const N = SERVE.length, A = .07, B = .85;   // abertura até A, bebidas até B, depois o mergulho
const cena = $('cena'), hero = $('inicio'), cv = $('palco'); let S = null;
try { S = criarCopo(cv); } catch (e){ console.warn('Sem 3D neste aparelho:', e && e.message); document.documentElement.classList.add('sem3d'); }

if (S){
  const beb = $('bebidas'), pts = $('pontos'), et = $('etiq'), copy = document.querySelector('.hero-copy');
  beb.innerHTML = SERVE.map(([id, , n]) => `<div class="bebida" data-b="${id}"><h2 class="so">${n.join(' ')}</h2><p></p><div class="acoes"><button type="button" class="bt" data-item="${id}"></button><button type="button" class="bt vz" data-mais-b="${id}">Pôr na mesa</button></div></div>`).join('');
  pts.innerHTML = SERVE.map(([, , n], i) => `<button type="button" data-p="${i}" aria-label="${n.join(' ')}"></button>`).join('');
  const bs = [...beb.children], ps = [...pts.children];
  /* se a dona mudar o nome no painel, o letreiro muda junto */
  const nomes = i => { const it = acha(SERVE[i][0]); if (!it) return SERVE[i][2]; const w = it.name.replace(/Trindad.s\s*/i, '').replace(/ Curto$/, '').split(' '); if (w.length < 2) return w; const m = Math.ceil(w.length / 2); return [w.slice(0, m).join(' '), w.slice(m).join(' ')]; };
  function textos(){ bs.forEach(b => { const it = acha(b.dataset.b), [v, m] = b.querySelectorAll('button'); b.querySelector('p').textContent = it ? it.detail : 'Fora do cardápio por enquanto.'; v.hidden = !it; m.hidden = !it || it.esgotado; if (it) v.textContent = it.esgotado ? 'Esgotado hoje' : 'Ver por ' + preco(it); }); }
  textos(); document.addEventListener('trindads:itens', () => { textos(); if (modo === 'cena' && passoAt >= 0) nomeia(true); }); beb.addEventListener('click', e => { const b = e.target.closest('[data-mais-b]'); if (b){ TR.poe(b.dataset.maisB); S.empurra(.7, .4); } });
  const topoDe = () => hero.getBoundingClientRect().top + scrollY, curso = () => hero.offsetHeight - innerHeight;
  ps.forEach((b, i) => b.onclick = () => scrollTo({top: topoDe() + curso() * (A + (B - A) * (i + .45) / N), behavior: calmo ? 'auto' : 'smooth'}));

  const rampa = (v, a, b) => lim((v - a) / (b - a), 0, 1);
  /* os grãos nunca passam na frente das letras */
  S.lay.livre = (x, y) => modo === 'det' ? 1 : (passoAt < 0 ? 1 : 1 - rampa(x, largo ? .79 : .66, largo ? .83 : .74)) * (largo ? rampa(x, .60, .66) : rampa(y, .34, .42) * (1 - rampa(y, .66, .73)));
  let W = 0, H = 0, passoAt = -9, modo = 'cena', vis = true, det = null, gira = null, largo = false, abriu = false, vy = 0, ly = scrollY, tiltX = 0, tiltY = 0;
  const lugares = () => { const it = passoAt < 0; S.lay.fio = it && !largo ? .27 : 3; largo ? S.lugar(it ? .74 : .70, it ? .84 : .845, it ? .60 : .58) : S.lugar(.5, it ? .74 : .70, it ? .315 : .335); };
  function nomeia(ja){ if (passoAt < 0) return S.nome([' '], {ja}); const n = nomes(passoAt); largo ? S.nome(n, {topo: .20, larg: .56, alt: .42, cx: .345, ja}) : S.nome(n, {topo: Math.max(.105, 84 / H), larg: .92, alt: .24, ja}); }
  function mede(){ const el = modo === 'det' ? det : cena; const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; if (modo === 'cena'){ W = w; H = h; largo = w > 860; } S.tamanho(w, h); if (modo === 'cena'){ lugares(); nomeia(true); } else S.lay.fio = 3, S.lugar(.5, .87, .66, true); }
  function serve(i, ja){ if (i === passoAt) return; const antes = passoAt; passoAt = i; const [id, c] = SERVE[Math.max(0, i)]; corAlvo = c; S.set(RECEITAS[id], {ja}); if (antes !== -9) S.empurra(i > antes ? .8 : -.8, .3); lugares(); nomeia(ja);
    copy.classList.toggle('sai', i >= 0); $('role').classList.toggle('off', i >= 0); pts.classList.toggle('on', i >= 0); bs.forEach((b, k) => b.classList.toggle('on', k === i)); ps.forEach((b, k) => b.setAttribute('aria-current', k === i));
    et.classList.remove('on'); et.innerHTML = i >= 0 ? RECEITAS[id].camadas.map(x => `<span>${x[0]}</span>`).join('') : ''; clearTimeout(serve.t); if (i >= 0) serve.t = setTimeout(() => et.classList.add('on'), 700); S.lay.tgiro += .9; }
  let corAlvo = SERVE[0][1]; const alvoC = S.corFundo.clone();
  function rola(){ const p = lim((scrollY - topoDe()) / curso(), 0, 1), i = p < A ? -1 : Math.min(N - 1, Math.floor((p - A) / (B - A) * N)), m = lim((p - B) / (1 - B - .02), 0, 1); if (modo === 'cena'){ serve(i, false); S.lay.mer = m; S.lay.graos = lim(1 - m * 3, 0, 1); S.lay.voo = p * 9; if (m > 0){ et.classList.remove('on'); pts.classList.remove('on'); bs[N - 1].classList.toggle('on', m < .12); } else if (i >= 0){ pts.classList.add('on'); bs[i].classList.add('on'); }
      $('funde').style.opacity = lim((m - .72) / .24, 0, 1); S.lay.tforca = m > .04 ? 0 : 1; if (m === 0 && i >= 0 && !et.classList.contains('on')){ clearTimeout(serve.t); serve.t = setTimeout(() => et.classList.add('on'), 500); } } vy += lim((scrollY - ly) * .004, -.2, .2); ly = scrollY; acorda(); }
  let raf = 0, ult = 0, med = [], nivelQ = 0; const NQ = [Math.min(devicePixelRatio || 1, 2), 1.4, 1.05, .8];
  function acorda(){ if (!raf && (vis || modo === 'det') && !document.hidden){ ult = performance.now(); raf = requestAnimationFrame(quadro); } }
  function quadro(t){ raf = 0; if (document.hidden || (modo === 'cena' && !vis)) return; const dt = (t - ult) / 1000; ult = t; vy *= .9; S.bal.ix = lim(tiltX + vy * .5, -.24, .24); S.bal.iz = lim(tiltY + vy, -.24, .24); alvoC.set(corAlvo); S.corFundo.lerp(alvoC, 1 - Math.exp(-Math.min(dt, .05) * 4.5));
    if (dt > .001 && dt < .5){ med.push(dt); if (med.length > 50){ const m = med.sort((a, b) => a - b)[25]; med = []; if (m > .026 && nivelQ < 3 && NQ[nivelQ + 1] < S.dpr + .01) S.qualidade(NQ[++nivelQ]); else if (m > .026 && nivelQ < 3) nivelQ++; } }
    S.passo(dt); S.desenha();
    if (modo === 'cena' && passoAt >= 0 && et.classList.contains('on')){ const e = S.etiquetas(), k = [...et.children]; const y = e.map(x => x.y); for (let i = 1; i < y.length; i++) y[i] = Math.min(y[i], y[i - 1] - 34); k.forEach((s, i) => { if (e[i]) s.style.transform = `translate(${Math.min(e[i].x + 5, W - (largo ? 215 : 96))}px,${y[i] - s.offsetHeight / 2}px)`; }); }
    raf = requestAnimationFrame(quadro); }
  new IntersectionObserver(e => { vis = e[0].isIntersecting; acorda(); }).observe(cena); document.addEventListener('visibilitychange', acorda); addEventListener('scroll', rola, {passive: true});
  let lw = 0; new ResizeObserver(() => { if (modo === 'cena' && (Math.abs(cena.clientWidth - lw) > 1 || Math.abs(cena.clientHeight - H) > 120)){ lw = cena.clientWidth; mede(); acorda(); } }).observe(cena);
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse'){ tiltX = (e.clientX / innerWidth - .5) * .16; tiltY = (e.clientY / innerHeight - .5) * .10; } if (gira && modo === 'det'){ S.lay.tgiro = gira[1] + (e.clientX - gira[0]) * .012; S.empurra((e.movementX || 0) * .012, 0); } }, {passive: true});
  addEventListener('deviceorientation', e => { if (e.gamma == null || calmo) return; tiltX = lim(e.gamma / 90, -.22, .22); tiltY = lim((e.beta - 45) / 140, -.16, .16); });
  cv.addEventListener('pointerdown', e => { if (modo === 'det') gira = [e.clientX, S.lay.tgiro]; else S.empurra(.8, .5); }); addEventListener('pointerup', () => { gira = null; }); addEventListener('pointercancel', () => { gira = null; });

  /* o mesmo copo aparece no detalhe de cada bebida */
  window.Palco = {
    abre(el, rec, cor){ modo = 'det'; det = el; el.prepend(cv); cv.style.opacity = 1; corAlvo = cor; S.fundo(cor); S.lay.mer = 0; S.lay.graos = .8; S.nome([' '], {ja: true}); S.set(rec, {cheio: false, ja: true}); S.est.nivel = 0; mede(); if (calmo) S.set(rec, {ja: true}); else setTimeout(() => S.encher(), 120); acorda(); },
    fecha(){ if (modo !== 'det') return; modo = 'cena'; cv.style.opacity = ''; cena.prepend(cv); const i = passoAt; passoAt = -9; mede(); serve(i, true); S.fundo(SERVE[Math.max(0, i)][1]); mede(); rola(); }, S};

  document.fonts && Promise.all(['italic 600 40px Gelasio']).then(() => document.fonts.load('italic 600 40px Gelasio')).then(() => nomeia(true)).catch(() => {});
  mede(); { const p = lim((scrollY - topoDe()) / curso(), 0, 1); if (p < A){ passoAt = -9; serve(-1, true); S.set(RECEITAS['11'], {cheio: false, ja: true}); S.est.nivel = 0; } else rola(); }
  mede(); S.lay.s = S.lay.ts; S.lay.x = S.lay.tx; S.lay.y = S.lay.ty; S.fundo(corAlvo); cena.classList.add('vivo');
  const comeca = () => { if (abriu) return; abriu = true; if (passoAt < 0) calmo ? S.set(RECEITAS['11'], {ja: true}) : S.encher(); }; $('abre') && !$('abre').classList.contains('vai') ? document.addEventListener('trindads:abriu', comeca) : comeca(); setTimeout(comeca, 4800);
  acorda();
}

/* ================= latte art ================= */
{ const c = $('leite'); let L = null; try { L = criarLeite(c); } catch (e){ console.warn('Latte art:', e && e.message); }
  if (!L) document.querySelector('.barista').hidden = true;
  else { L.tam(Math.min(900, Math.round(Math.min(c.clientWidth || 360, 600) * Math.min(devicePixelRatio || 1, 2)))); let raf = 0, ult = 0, vis = false, auto = null, mexeu = false, lev = true;
    const fers = [...document.querySelectorAll('[data-fer]')], fer = f => { L.toque.fer = f; fers.forEach(b => b.setAttribute('aria-pressed', b.dataset.fer === f)); }; fers.forEach(b => b.onclick = () => fer(b.dataset.fer));
    const acorda = () => { if (!raf && vis && !document.hidden){ ult = performance.now(); raf = requestAnimationFrame(q); } };
    function robo(dt){ auto.t += dt; const p = DESENHOS[auto.n](auto.t); if (!p){ auto = null; L.solta(); fer('leite'); return; } if (p[2]){ if (lev){ Object.assign(L.toque, {on: true, x: p[0], y: p[1], ax: p[0], ay: p[1], fer: p[2]}); lev = false; } L.toque.fer = p[2]; L.toque.x = p[0]; L.toque.y = p[1]; } else { L.solta(); lev = true; Object.assign(L.toque, {x: p[0], y: p[1], ax: p[0], ay: p[1]}); } }
    function q(t){ raf = 0; if (!vis || document.hidden) return; const dt = lim((t - ult) / 1000, .008, .034); ult = t; if (auto) robo(dt); if (L.passo(dt) || auto){ L.desenha(); raf = requestAnimationFrame(q); } }
    const mostra = n => { L.limpar(); lev = true; auto = {n, t: 0}; acorda(); }; document.querySelectorAll('[data-des]').forEach(b => b.onclick = () => { mexeu = true; mostra(b.dataset.des); });
    const f = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    c.addEventListener('pointerdown', e => { if (auto){ auto = null; L.solta(); fer('leite'); } if (!mexeu){ mexeu = true; L.limpar(); } try { c.setPointerCapture(e.pointerId); } catch (_) {} L.baixa(...f(e)); acorda(); }); c.addEventListener('pointermove', e => { if (L.toque.on && !auto) L.move(...f(e)); }); ['pointerup', 'pointercancel'].forEach(k => c.addEventListener(k, () => { if (!auto) L.solta(); }));
    $('leite-novo').onclick = () => { auto = null; mexeu = true; L.solta(); L.limpar(); fer('leite'); L.desenha(); $('leite-aviso').textContent = ''; acorda(); };
    $('leite-guarda').onclick = async () => { const k = document.createElement('canvas'); k.width = 1080; k.height = 1350; const g = k.getContext('2d'); g.fillStyle = '#d9a441'; g.fillRect(0, 0, 1080, 1350); L.desenha(); g.drawImage(c, 90, 110, 900, 900); g.fillStyle = '#2a1710'; g.textAlign = 'center'; g.font = 'italic 600 76px Gelasio, Georgia, serif'; g.fillText('Meu latte art', 540, 1140); g.font = '700 34px "DM Sans", sans-serif'; g.fillText('Trindad’s Coffee · Av. Casa Verde, 191', 540, 1210); const b = await new Promise(r => k.toBlob(r, 'image/jpeg', .92)), a = new File([b], 'meu-latte-art.jpg', {type: 'image/jpeg'});
      if (navigator.canShare && navigator.canShare({files: [a]})) try { await navigator.share({files: [a], title: 'Meu latte art na Trindad’s'}); return; } catch (e){ if (e.name === 'AbortError') return; } const l = document.createElement('a'); l.href = URL.createObjectURL(b); l.download = 'meu-latte-art.jpg'; l.click(); $('leite-aviso').textContent = 'Desenho guardado nas suas imagens ou downloads.'; };
    new IntersectionObserver(e => { vis = e[0].isIntersecting; if (vis && !mexeu && !auto && !c.dataset.v && e[0].intersectionRatio > .4){ c.dataset.v = 1; calmo ? L.desenha() : mostra('folha'); } acorda(); }, {threshold: [0, .45]}).observe(c); L.desenha(); } }
