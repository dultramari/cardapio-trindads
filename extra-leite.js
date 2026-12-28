/* Desenhe no café: só é baixado quando o cliente toca no extra. */
import {criarLeite, DESENHOS} from './leite.js';
const $ = i => document.getElementById(i), lim = (x, a, b) => Math.min(b, Math.max(a, x)), {calmo} = window.TR;
let ABRE = null, FECHA = null;
{ const c = $('leite'); let L = null; try { L = criarLeite(c); } catch (e){ console.warn('Latte art:', e && e.message); }
  if (L) { let tam = 0; const ajusta = () => { tam = Math.min(900, Math.round(Math.min(c.clientWidth || 360, 600) * Math.min(devicePixelRatio || 1, 2))); L.tam(tam); }; let raf = 0, ult = 0, vis = false, auto = null, mexeu = false, lev = true;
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
    ABRE = () => { vis = true; if (!c.width || !tam) { ajusta(); } if (!mexeu && !auto && !c.dataset.v){ c.dataset.v = 1; calmo ? L.desenha() : mostra('folha'); } acorda(); }; FECHA = () => { vis = false; };
    document.getElementById('tela-leite').addEventListener('close', () => { FECHA(); L.solta(); });
  } }
export const abre = () => ABRE ? ABRE() : false;
