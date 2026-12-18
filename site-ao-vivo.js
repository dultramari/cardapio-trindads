/* Trindad's Coffee · configurações do site feitas pelo painel (aba "Site"), dez/2026.
   Tudo fica na coleção "config" do Firebase (o site lê, só o dono altera; não precisa mudar as regras):
   - config/site ............ ordem e visibilidade das seções, textos, tópicos novos, galeria da Roda e quais fotos foram trocadas;
   - config/site-foto-<foto>  foto nova de cada lugar do site;
   - config/site-roda-<id> .. fotos da galeria da Roda de Sabores;
   - config/site-topico-<id>  foto de cada tópico novo;
   - config/site-status-<id>  fotos do status (como o do Instagram), que aparecem em bolinhas no topo do cardápio.
   Vídeos: o arquivo fica no Firebase Storage (pasta site/videos) e o item guarda {url, path, dur};
   a capa do vídeo fica no lugar da foto, então sem o vídeo o site mostra a capa.
   O painel (painel.html) usa a mesma lista de seções e fotos daqui.
   Se o Firebase não responder, o site fica exatamente como está no index.html. */

/* Seções do site. "fixa" = fica sempre no topo. "t" = onde estão a linha pequena (eyebrow), o título e o texto. */
const TOPO = {eyebrow:':scope .section-top .eyebrow', titulo:':scope .section-top h2', texto:':scope .section-top > p'};
export const SECOES = [
  {id:'novidade', nome:'Novidade do cardápio', fixa:true},
  {id:'inicio', nome:'Abertura', fixa:true, t:{eyebrow:':scope .hero-copy > .eyebrow', titulo:':scope .hero-copy > h1', texto:':scope .hero-copy > .intro'}},
  {id:'destaques', nome:'Destaques da casa', t:{eyebrow:':scope .highlight-intro > .eyebrow', titulo:':scope .highlight-intro > h2', texto:':scope .highlight-intro > p:not(.eyebrow)'}},
  {id:'vitrine', nome:'Vitrine · fotos da casa', t:{eyebrow:':scope .vit-head .eyebrow', titulo:':scope .vit-head h2', texto:':scope .vit-head > p'}},
  {id:'cardapio', nome:'Cardápio', t:TOPO},
  {id:'experiencia', nome:'O espaço', t:{eyebrow:':scope .experience-copy > .eyebrow', titulo:':scope .experience-copy > h2', texto:':scope .experience-copy > p:not(.eyebrow)'}},
  {id:'nossa-historia', nome:'Nossa história', historia:true, t:{eyebrow:':scope .historia-lado > .eyebrow', titulo:':scope .historia-lado > h2'}},
  {id:'junto-a-janela', nome:'Momentos à mesa · mural dos clientes', t:TOPO},
  {id:'momentos', nome:'Um café para cada momento', t:TOPO},
  {id:'seu-cafe', nome:'Qual é o seu momento de café?', t:{eyebrow:':scope > .eyebrow', titulo:':scope .guide-head > h2', texto:':scope .guide-head > p'}},
  {id:'galeria', nome:'Galeria do espaço', t:TOPO},
  {id:'galeria-roda', nome:'Galeria da Roda de Sabores', t:TOPO},
  {id:'visita', nome:'Como chegar', t:{eyebrow:':scope .visit-copy > .eyebrow', titulo:':scope .visit-copy > h2', texto:':scope .visit-copy > p:not(.eyebrow):not(.visit-note)'}},
  {id:'duvidas', nome:'Dúvidas', t:{eyebrow:':scope > div:first-child > .eyebrow', titulo:':scope > div:first-child > h2', texto:':scope > div:first-child > p:not(.eyebrow)'}},
  {id:'avaliar', nome:'Avalie no Google', t:{eyebrow:':scope .avaliar-texto > .eyebrow', titulo:':scope .avaliar-texto > h2', texto:':scope .avaliar-texto > p:not(.eyebrow)'}}
];

/* Lugares do site onde a dona pode trocar a foto (marcados com data-slot no index.html). */
export const SLOTS = [
  {id:'abertura', nome:'Abertura', onde:'A primeira foto do site, ao lado do título.', secao:'inicio', formato:'em pé', padrao:'fotos/saboreie-sem-pressa.jpg'},
  {id:'cardapio', nome:'Cardápio', onde:'Ao lado das categorias do cardápio.', secao:'cardapio', formato:'em pé', exemplo:true},
  {id:'espaco', nome:'O espaço', onde:'Seção “Tem lugares que pedem mais um café”.', secao:'experiencia', formato:'deitada', exemplo:true},
  {id:'momento-1', nome:'Momentos à mesa · 1', onde:'Exemplo do mural. Sai sozinha quando chegam fotos de clientes.', secao:'junto-a-janela', formato:'em pé', exemplo:true},
  {id:'momento-2', nome:'Momentos à mesa · 2', onde:'Exemplo do mural. Sai sozinha quando chegam fotos de clientes.', secao:'junto-a-janela', formato:'em pé', exemplo:true},
  {id:'galeria-1', nome:'Galeria do espaço · 1', onde:'“Um convite para ficar”, a foto alta.', secao:'galeria', formato:'em pé', exemplo:true},
  {id:'galeria-2', nome:'Galeria do espaço · 2', onde:'“Um convite para ficar”, a de cima.', secao:'galeria', formato:'deitada', exemplo:true},
  {id:'galeria-3', nome:'Galeria do espaço · 3', onde:'“Um convite para ficar”, a de baixo.', secao:'galeria', formato:'deitada', exemplo:true},
  {id:'visita', nome:'Como chegar', onde:'Ao lado do endereço e do botão de rota.', secao:'visita', formato:'deitada', exemplo:true}
];

/* ---------- Vídeos: tocam mudos, em loop, só quando aparecem na tela ---------- */
export const urlVideo = u => { u = String(u || ''); return /^https:\/\/(firebasestorage\.googleapis\.com|storage\.googleapis\.com|[\w.-]+\.firebasestorage\.app)\//.test(u) || /^blob:/.test(u) ? u : ''; };
let obsVideo = null;
function observarVideo(v){
  const tocar = () => { if (v.preload !== 'auto') v.preload = 'auto'; const p = v.play(); if (p) p.catch(() => {}); };
  if (!('IntersectionObserver' in window)){ tocar(); return; }
  if (!obsVideo) obsVideo = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.__tocar && e.target.__tocar(); else e.target.pause(); }), {threshold: .2});
  v.__tocar = tocar; obsVideo.observe(v);
}
export function videoNoLugar(caixa, video, capa){
  if (!caixa) return null;
  let v = caixa.querySelector(':scope > video.midia-video');
  const url = video && urlVideo(video.url);
  if (!url){ if (v){ if (obsVideo) obsVideo.unobserve(v); v.pause(); v.remove(); } caixa.classList.remove('com-video'); return null; }
  if (!v){
    v = document.createElement('video'); v.className = 'midia-video';
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
    ['muted', 'playsinline', 'loop'].forEach(a => v.setAttribute(a, '')); v.setAttribute('aria-hidden', 'true');
    caixa.appendChild(v); observarVideo(v);
  }
  if (capa && v.getAttribute('poster') !== capa) v.setAttribute('poster', capa);
  if (v.getAttribute('src') !== url) v.setAttribute('src', url);
  caixa.classList.add('com-video');
  return v;
}
/* Vídeo em tela cheia, com som e controles (galeria da Roda) */
let vidDlg = null;
export function abrirVideo(url, capa, titulo){
  url = urlVideo(url); if (!url) return;
  if (!vidDlg){
    vidDlg = document.createElement('dialog'); vidDlg.className = 'vid-view'; vidDlg.setAttribute('aria-label', 'Vídeo do Trindad’s Coffee');
    vidDlg.innerHTML = '<video controls playsinline></video><button class="st-fechar" type="button" aria-label="Fechar o vídeo">×</button>';
    document.body.appendChild(vidDlg);
    vidDlg.querySelector('button').addEventListener('click', () => vidDlg.close());
    vidDlg.addEventListener('close', () => { const v = vidDlg.querySelector('video'); v.pause(); v.removeAttribute('src'); v.load(); document.documentElement.classList.remove('st-aberto'); });
  }
  const v = vidDlg.querySelector('video'); v.setAttribute('poster', capa || ''); v.src = url; if (titulo) v.setAttribute('aria-label', titulo);
  vidDlg.showModal(); document.documentElement.classList.add('st-aberto');
  const p = v.play(); if (p) p.catch(() => {});
}

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CACHE = 'trindads-site-v1';

/* ---------- Leitura dos textos (usada também para gerar os textos originais do painel) ---------- */
function htmlParaTexto(html){
  const d = document.createElement('div');
  d.innerHTML = String(html).replace(/<br\s*\/?>/gi, '\n');
  return d.textContent.split('\n').map(l => l.replace(/\s+/g, ' ').trim()).join('\n').replace(/^\n+/, '');
}
function lerTitulo(el){
  const m = el.innerHTML.match(/^([\s\S]*?)<em[^>]*>([\s\S]*?)<\/em>\s*$/i);
  if (!m) return {titulo: htmlParaTexto(el.innerHTML).trim(), destaque: ''};
  return {titulo: htmlParaTexto(m[1]).replace(/^\s+/, '').replace(/[ \t]+$/, ''), destaque: htmlParaTexto(m[2]).trim()};
}
const todos = (sec, sel) => sel ? [...sec.querySelectorAll(sel)].filter(n => !n.dataset.criado) : [];
function lerHistoria(sec){
  return [...sec.querySelectorAll('.historia-carta p')].map(p => (p.classList.contains('historia-cafe') ? '> ' : '') + htmlParaTexto(p.innerHTML).trim()).join('\n\n');
}
export function lerPadroes(){
  const out = {};
  SECOES.forEach(s => {
    const sec = document.getElementById(s.id); if (!sec || !s.t) return;
    const o = {}, eb = todos(sec, s.t.eyebrow)[0], ti = todos(sec, s.t.titulo)[0], tx = todos(sec, s.t.texto);
    if (eb) o.eyebrow = eb.textContent.replace(/\s+/g, ' ').trim();
    if (ti) Object.assign(o, lerTitulo(ti));
    if (tx.length) o.texto = tx.map(p => htmlParaTexto(p.innerHTML).trim()).join('\n\n');
    if (s.historia) o.historia = lerHistoria(sec);
    out[s.id] = o;
  });
  return out;
}

/* ---------- Escrita dos textos ---------- */
const linhas = t => esc(t).replace(/\n/g, '<br/>');
const paragrafos = t => String(t || '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
const ORIG = new WeakMap();   // elemento -> innerHTML original
const MOD = new WeakSet();    // elementos que estão com texto do painel
function guarda(el){ if (!ORIG.has(el)) ORIG.set(el, el.innerHTML); }
function restaura(el){ if (MOD.has(el)){ el.innerHTML = ORIG.get(el); MOD.delete(el); } }

function textoSimples(el, valor){ guarda(el); if (valor == null) restaura(el); else { el.textContent = valor; MOD.add(el); } }
function textoTitulo(el, o){
  guarda(el);
  if (o.titulo == null && o.destaque == null){ restaura(el); return; }
  MOD.add(el);
  const t = String(o.titulo ?? ''), d = String(o.destaque ?? '').trim();
  el.innerHTML = linhas(t) + (d ? (t && !/\n$/.test(t) ? ' ' : '') + '<em>' + linhas(d) + '</em>' : '');
}
function textoParagrafos(sec, nos, valor){
  nos.forEach(guarda);
  sec.querySelectorAll('[data-criado="texto"]').forEach(n => n.remove());
  if (valor == null){ nos.forEach(n => { if (MOD.has(n)) n.hidden = false; restaura(n); }); return; }
  const ps = paragrafos(valor); if (!nos.length) return;
  nos.forEach(n => MOD.add(n));
  nos.forEach((n, i) => { n.hidden = i > 0 || !ps.length; });
  if (!ps.length) return;
  nos[0].innerHTML = linhas(ps[0]);
  let ant = nos[0];
  ps.slice(1).forEach(p => {
    const n = document.createElement(nos[0].tagName); n.className = nos[0].className; n.dataset.criado = 'texto';
    n.innerHTML = linhas(p); ant.after(n); ant = n;
  });
}
let HIST_ORIG = null, HIST_CLASSES = {};
function textoHistoria(sec, valor){
  const art = sec.querySelector('.historia-carta'); if (!art) return;
  const botao = art.querySelector('.historia-mais');
  if (HIST_ORIG == null){
    HIST_ORIG = art.innerHTML;
    // parágrafos que continuam iguais ao original mantêm o estilo que tinham (assinatura, convite etc.)
    art.querySelectorAll('p').forEach(p => { if (p.className) HIST_CLASSES[htmlParaTexto(p.innerHTML).trim()] = p.className; });
  }
  if (valor == null){ if (art.dataset.editada){ art.innerHTML = HIST_ORIG; delete art.dataset.editada; } return; }
  const ps = paragrafos(valor); if (!ps.length) return;
  const p = (t, i) => {
    let cls = i === 0 ? 'historia-abre' : '';
    if (/^>\s*/.test(t)){ cls = 'historia-cafe'; t = t.replace(/^>\s*/, ''); }
    else if (HIST_CLASSES[t.trim()]) cls = HIST_CLASSES[t.trim()];
    else if (i === ps.length - 1 && i > 0) cls = 'historia-fecho';
    return `<p${cls ? ` class="${cls}"` : ''}>${linhas(t)}</p>`;
  };
  const vis = ps.slice(0, 3).map(p).join(''), resto = ps.slice(3).map((t, i) => p(t, i + 3)).join('');
  art.innerHTML = vis + (resto ? `<div class="historia-resto" id="historia-resto">${resto}</div>` : '');
  if (botao && resto) art.appendChild(botao);
  art.dataset.editada = '1';
}
function aplicarTextos(textos){
  SECOES.forEach(s => {
    const sec = document.getElementById(s.id); if (!sec || !s.t) return;
    const o = (textos && textos[s.id]) || {};
    const eb = todos(sec, s.t.eyebrow)[0], ti = todos(sec, s.t.titulo)[0];
    if (eb) textoSimples(eb, o.eyebrow ?? null);
    if (ti) textoTitulo(ti, o);
    if (s.t.texto) textoParagrafos(sec, todos(sec, s.t.texto), o.texto ?? null);
    if (s.historia) textoHistoria(sec, o.historia ?? null);
  });
}

/* ---------- Ordem e visibilidade das seções ---------- */
let ORDEM_PADRAO = null;
const moveis = () => SECOES.filter(s => !s.fixa).map(s => s.id);
function linkSeguro(l){
  l = String(l || '').trim();
  if (/^(https?:\/\/|mailto:|tel:)/i.test(l) || /^#[\w-]+$/.test(l)) return l;
  return '';
}
function htmlTopico(id, t){
  const link = linkSeguro(t.link), ext = /^https?:/i.test(link);
  return `<div class="topico-inner${t.foto ? '' : ' sem-foto'}${t.lado === 'direita' ? ' foto-direita' : ''}">`
    + (t.foto ? `<figure class="topico-foto"><img alt="${esc(t.titulo || 'Foto do Trindad’s Coffee')}" loading="lazy" data-topico-img="${esc(id)}"></figure>` : '')
    + `<div class="topico-texto">${t.etiqueta ? `<p class="eyebrow">${esc(t.etiqueta)}</p>` : ''}`
    + `<h2>${linhas(t.titulo || '')}${t.destaque ? ' <em>' + linhas(t.destaque) + '</em>' : ''}</h2>`
    + paragrafos(t.texto).map(p => `<p>${linhas(p)}</p>`).join('')
    + (t.botao && link ? `<a class="button" href="${esc(link)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${esc(t.botao)} <span aria-hidden="true">↗</span></a>` : '')
    + `</div></div>`;
}
function aplicarTopicos(topicos, carregar){
  const main = document.getElementById('conteudo'); if (!main) return;
  const ids = Object.keys(topicos || {});
  main.querySelectorAll(':scope > section[data-topico]').forEach(s => { if (!ids.includes(s.dataset.topico)) s.remove(); });
  ids.forEach(id => {
    const t = topicos[id], sid = 'topico-' + id;
    let sec = document.getElementById(sid);
    if (!sec){
      sec = document.createElement('section'); sec.id = sid; sec.dataset.topico = id;
      const antes = document.getElementById('visita'); antes ? antes.before(sec) : main.appendChild(sec);
    }
    const chave = JSON.stringify(t);
    sec.className = 'topico section' + (t.visual === 'verde' ? ' topico-verde' : '');
    if (sec.dataset.chave !== chave){ sec.dataset.chave = chave; sec.innerHTML = htmlTopico(id, t); }
    const img = sec.querySelector('[data-topico-img]'), fig = sec.querySelector('.topico-foto');
    const vid = videoNoLugar(fig, t.video, null);
    if (img && t.foto && carregar) carregar('site-topico-' + id, t.foto).then(src => { if (src){ img.src = src; if (vid) vid.setAttribute('poster', src); } }).catch(() => {});
  });
}
function aplicarLayout(site){
  const main = document.getElementById('conteudo'); if (!main) return;
  if (!ORDEM_PADRAO) ORDEM_PADRAO = moveis().filter(id => document.getElementById(id));
  const topicos = Object.keys(site.topicos || {}).map(id => 'topico-' + id);
  const existe = id => !!document.getElementById(id);
  let ordem = (Array.isArray(site.ordem) ? site.ordem : []).filter((id, i, a) => existe(id) && a.indexOf(id) === i);
  ORDEM_PADRAO.forEach((id, i) => {
    if (ordem.includes(id)) return;
    let pos = 0; for (let k = i - 1; k >= 0; k--){ const p = ordem.indexOf(ORDEM_PADRAO[k]); if (p >= 0){ pos = p + 1; break; } }
    ordem.splice(pos, 0, id);
  });
  topicos.forEach(id => { if (!ordem.includes(id)){ const v = ordem.indexOf('visita'); ordem.splice(v < 0 ? ordem.length : v, 0, id); } });
  let ant = main.querySelector(':scope > .ribbon') || document.getElementById('inicio');
  ordem.forEach(id => { const el = document.getElementById(id); if (!el || !ant) return; if (ant.nextElementSibling !== el) ant.after(el); ant = el; });
  const ocultas = new Set(Array.isArray(site.ocultas) ? site.ocultas : []);
  [...ordem].forEach(id => document.getElementById(id)?.classList.toggle('sec-oculta', ocultas.has(id)));
  // links do menu e botões que levam a uma seção escondida também somem
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    if (a.hasAttribute('data-abrir-envio')) return;
    const alvo = a.getAttribute('href').slice(1);
    a.classList.toggle('link-oculto', ocultas.has(alvo));
  });
}

/* ---------- Galeria da Roda de Sabores ---------- */
let rodaVisivel = false, rodaObs = null, encherRoda = null;
function aplicarRoda(roda, carregar){
  const sec = document.getElementById('galeria-roda'); if (!sec) return;
  const itens = (roda && Array.isArray(roda.itens) ? roda.itens : []).filter(x => x && x.id);
  sec.hidden = !itens.length || (roda && roda.ativo === false);
  const btn = sec.querySelector('.rg-roda'); if (btn) btn.hidden = !(roda && roda.botao);
  const grid = sec.querySelector('.rg-grid'); if (!grid) return;
  const chave = JSON.stringify(itens);
  grid.dataset.n = String(itens.length);
  if (grid.dataset.chave !== chave){
    grid.dataset.chave = chave;
    grid.innerHTML = itens.map((x, i) => `<figure class="rg-card${x.video && urlVideo(x.video.url) ? ' tem-video' : ''}" role="listitem" data-roda="${esc(x.id)}" tabindex="0">`
      + `<img alt="${esc(x.legenda || 'Roda de Sabores no Trindad’s Coffee')}" loading="lazy">`
      + (x.legenda ? `<figcaption><span>${String(i + 1).padStart(2, '0')}</span>${esc(x.legenda)}</figcaption>` : '') + `</figure>`).join('');
  }
  const encher = () => itens.forEach(x => {
    const card = grid.querySelector(`[data-roda="${CSS.escape(x.id)}"]`), img = card && card.querySelector('img');
    if (img && !img.getAttribute('src') && carregar) carregar('site-roda-' + x.id, x.v).then(src => { if (src){ img.src = src; card.classList.add('pronta'); if (x.video) videoNoLugar(card, x.video, src); } }).catch(() => {});
  });
  if (rodaVisivel) encher();
  else if (!rodaObs && 'IntersectionObserver' in window){
    rodaObs = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)){ rodaVisivel = true; rodaObs.disconnect(); encherRoda && encherRoda(); } }, {rootMargin:'900px 0px'});
    rodaObs.observe(sec);
  } else if (!('IntersectionObserver' in window)) { rodaVisivel = true; encher(); }
  encherRoda = encher;
}
function ligarRodaFoto(){
  const abrir = card => {
    const vid = card.querySelector('video.midia-video');
    if (vid){ abrirVideo(vid.getAttribute('src'), vid.getAttribute('poster'), card.querySelector('figcaption')?.lastChild?.textContent || 'Roda de Sabores'); return; }
    const img = card.querySelector('img'); if (!img || !img.getAttribute('src')) return;
    const dlg = document.getElementById('photo-dialog'), big = document.getElementById('large-photo-img'), tit = document.getElementById('photo-title');
    if (!dlg || !big || typeof dlg.showModal !== 'function') return;
    document.getElementById('large-photo').className = 'photo natural-photo';
    big.src = img.src; big.alt = img.alt; if (tit) tit.textContent = card.querySelector('figcaption')?.lastChild?.textContent || 'Roda de Sabores';
    dlg.showModal();
  };
  document.addEventListener('click', e => { const c = e.target.closest('.rg-card'); if (c) abrir(c); });
  document.addEventListener('keydown', e => { const c = e.target.closest && e.target.closest('.rg-card'); if (c && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); abrir(c); } });
}

/* ---------- Status (como o do Instagram): bolinhas no topo e tela cheia ---------- */
const VISTOS = 'trindads-status-vistos';
const DUR = 5500;   // tempo de cada foto na tela (o vídeo dura o tempo dele, até 60 s)
let SOM_MUDO = false;
const lerVistos = () => { try { return new Set(JSON.parse(localStorage.getItem(VISTOS) || '[]')); } catch (e) { return new Set(); } };
function marcarVisto(id){ const v = lerVistos(); if (v.has(id)) return; v.add(id); try { localStorage.setItem(VISTOS, JSON.stringify([...v].slice(-300))); } catch (e) {} }
export function statusAtivos(st, agora = Date.now()){ return ((st && st.itens) || []).filter(x => x && x.id && (!x.expira || x.expira > agora)); }
function gruposStatus(itens){
  const m = new Map();
  [...itens].sort((a, b) => (a.criadoEm || 0) - (b.criadoEm || 0)).forEach(x => { const g = String(x.grupo || 'Hoje').trim() || 'Hoje'; if (!m.has(g)) m.set(g, []); m.get(g).push(x); });
  const vistos = lerVistos();
  return [...m.entries()].map(([nome, its]) => ({nome, itens: its, visto: its.every(x => vistos.has(x.id)), recente: Math.max(...its.map(x => x.criadoEm || 0))}))
    .sort((a, b) => (a.visto - b.visto) || (b.recente - a.recente));
}
const quando = t => { if (!t) return ''; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'agora' : m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.floor(m / 60)} h` : new Date(t).toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit'}); };
let STATUS = {grupos: [], carregar: null}, VIEW = null;
function aplicarStatus(st, carregar){
  const bar = document.getElementById('status'); if (!bar) return;
  STATUS.carregar = carregar; STATUS.dados = st;
  const grupos = gruposStatus(statusAtivos(st));
  if (!VIEW || !VIEW.dlg.open) STATUS.grupos = grupos;
  bar.hidden = !grupos.length;
  const track = bar.querySelector('.sb-track'); if (!track) return;
  track.innerHTML = grupos.map((g, i) => { const capa = g.itens[g.itens.length - 1];
    return `<button class="sb-item${g.visto ? ' visto' : ''}" type="button" role="listitem" data-status-grupo="${i}" aria-label="Ver o status ${esc(g.nome)}${g.visto ? '' : ' (novo)'}">`
      + `<span class="sb-anel"><img alt="" src="${esc(capa.thumb || '')}">${capa.video ? '<i class="sb-play" aria-hidden="true">▶</i>' : ''}</span><span class="sb-nome">${esc(g.nome)}</span></button>`; }).join('');
}
function montarViewer(){
  const dlg = document.createElement('dialog'); dlg.className = 'st-view'; dlg.setAttribute('aria-label', 'Status do Trindad’s Coffee');
  dlg.innerHTML = `<div class="st-palco"><img class="st-fundo" alt=""><img class="st-foto" alt=""><video class="st-video" playsinline preload="auto" hidden></video><div class="st-sombra"></div>
    <div class="st-barras"></div>
    <div class="st-topo"><span class="st-av" aria-hidden="true">T</span><span><b class="st-g"></b> <small class="st-q"></small></span><button class="st-som" type="button" hidden aria-label="Ligar o som">🔇</button><button class="st-fechar" type="button" aria-label="Fechar o status">×</button></div>
    <button class="st-zona st-ant" type="button" aria-label="Foto anterior"></button><button class="st-zona st-prox" type="button" aria-label="Próxima foto"></button>
    <div class="st-legenda"><p></p><a class="st-cta" hidden></a></div></div>`;
  document.body.appendChild(dlg);
  const $v = s => dlg.querySelector(s);
  VIEW = {dlg, g: 0, i: 0, ini: 0, gasto: 0, pausa: true, raf: 0, pronto: false};
  const barra = () => $v(`.st-barras i:nth-child(${VIEW.i + 1}) b`);
  function tick(t){
    if (!dlg.open) return;
    if (!VIEW.pausa && VIEW.pronto){
      const vd = $v('.st-video');
      const p = VIEW.video ? (vd.duration ? Math.min(1, vd.currentTime / Math.min(vd.duration, 60)) : 0) : Math.min(1, (VIEW.gasto + (t - VIEW.ini)) / DUR);
      const b = barra(); if (b) b.style.width = (p * 100) + '%'; if (p >= 1 || (VIEW.video && vd.ended)){ proximo(); }
    }
    VIEW.raf = requestAnimationFrame(tick);
  }
  const vd = $v('.st-video'), som = $v('.st-som');
  const mostraSom = () => { som.textContent = vd.muted ? '🔇' : '🔊'; som.setAttribute('aria-label', vd.muted ? 'Ligar o som' : 'Desligar o som'); };
  function tocarVideo(){
    vd.muted = SOM_MUDO; mostraSom();
    const p = vd.play();
    if (p) p.catch(e => { if (e && e.name === 'NotAllowedError' && !vd.muted){ vd.muted = true; mostraSom(); vd.play().catch(() => {}); } });
  }
  function pausar(){ if (VIEW.pausa) return; VIEW.gasto += performance.now() - VIEW.ini; VIEW.pausa = true; if (VIEW.video) vd.pause(); }
  function seguir(){ if (!VIEW.pausa) return; VIEW.ini = performance.now(); VIEW.pausa = false; if (VIEW.video && vd.paused) tocarVideo(); }
  function pararVideo(){ vd.pause(); vd.removeAttribute('src'); vd.load(); vd.hidden = true; som.hidden = true; }
  function mostrar(g, i){
    const grupo = STATUS.grupos[g]; if (!grupo){ fechar(); return; }
    const it = grupo.itens[i]; if (!it){ fechar(); return; }
    VIEW.g = g; VIEW.i = i; VIEW.gasto = 0; VIEW.pronto = false; VIEW.pausa = true;
    pararVideo(); VIEW.video = !!(it.video && urlVideo(it.video.url));
    marcarVisto(it.id);
    $v('.st-barras').innerHTML = grupo.itens.map((x, k) => `<i><b style="width:${k < i ? 100 : 0}%"></b></i>`).join('');
    $v('.st-g').textContent = grupo.nome; $v('.st-q').textContent = quando(it.criadoEm);
    const foto = $v('.st-foto'), fundo = $v('.st-fundo');
    fundo.src = it.thumb || ''; foto.removeAttribute('src'); foto.alt = it.legenda || ('Status do Trindad’s Coffee · ' + grupo.nome); foto.classList.remove('ok');
    $v('.st-legenda p').textContent = it.legenda || ''; $v('.st-legenda p').hidden = !it.legenda;
    const cta = $v('.st-cta'), link = linkSeguro(it.link);
    cta.hidden = !(it.botao && link);
    if (!cta.hidden){ cta.textContent = it.botao + ' ↗'; cta.href = link; if (/^https?:/i.test(link)){ cta.target = '_blank'; cta.rel = 'noopener'; } else { cta.removeAttribute('target'); cta.removeAttribute('rel'); } }
    const atual = it.id, aqui = () => dlg.open && STATUS.grupos[VIEW.g] === grupo && grupo.itens[VIEW.i]?.id === atual;
    if (VIEW.video){
      // vídeo: a capa aparece enquanto carrega; a barra anda com o vídeo
      if (STATUS.carregar) STATUS.carregar('site-status-' + it.id, it.v).then(src => { if (src && aqui()){ foto.src = src; foto.classList.add('ok'); vd.setAttribute('poster', src); } }).catch(() => {});
      vd.hidden = false; som.hidden = false; vd.src = urlVideo(it.video.url);
      const comecou = () => { if (!aqui() || VIEW.pronto) return; VIEW.pronto = true; VIEW.ini = performance.now(); VIEW.pausa = false; };
      vd.onplaying = comecou;
      vd.onerror = () => { if (!aqui()) return; VIEW.video = false; pararVideo(); VIEW.pronto = true; seguir(); };   // sem vídeo, fica a capa
      tocarVideo();
    } else {
      const pronto = src => { if (!aqui()) return; if (src){ foto.src = src; foto.classList.add('ok'); } VIEW.pronto = true; seguir(); };
      if (STATUS.carregar) STATUS.carregar('site-status-' + it.id, it.v).then(pronto).catch(() => pronto(null)); else pronto(null);
    }
    // já busca a próxima foto
    const prox = grupo.itens[i + 1] || (STATUS.grupos[g + 1] || {itens: []}).itens[0];
    if (prox && STATUS.carregar) STATUS.carregar('site-status-' + prox.id, prox.v).catch(() => {});
  }
  function proximo(){ const g = STATUS.grupos[VIEW.g]; if (VIEW.i < g.itens.length - 1) mostrar(VIEW.g, VIEW.i + 1); else if (VIEW.g < STATUS.grupos.length - 1) mostrar(VIEW.g + 1, 0); else fechar(); }
  function anterior(){ if (VIEW.i > 0) mostrar(VIEW.g, VIEW.i - 1); else if (VIEW.g > 0) mostrar(VIEW.g - 1, STATUS.grupos[VIEW.g - 1].itens.length - 1); else mostrar(VIEW.g, 0); }
  function fechar(){ cancelAnimationFrame(VIEW.raf); pararVideo(); if (dlg.open) dlg.close(); }
  VIEW.abrir = g => { STATUS.grupos = gruposStatus(statusAtivos(STATUS.dados)); if (!STATUS.grupos.length) return; dlg.showModal(); document.documentElement.classList.add('st-aberto'); mostrar(Math.min(g, STATUS.grupos.length - 1), 0); cancelAnimationFrame(VIEW.raf); VIEW.raf = requestAnimationFrame(tick); };
  som.addEventListener('click', () => { SOM_MUDO = !vd.muted ? true : false; vd.muted = SOM_MUDO; mostraSom(); });
  dlg.addEventListener('close', () => { cancelAnimationFrame(VIEW.raf); pararVideo(); document.documentElement.classList.remove('st-aberto'); aplicarStatus(STATUS.dados, STATUS.carregar); });
  $v('.st-fechar').addEventListener('click', fechar);
  $v('.st-cta').addEventListener('click', () => { if ((cta => cta.getAttribute('href') || '')($v('.st-cta')).startsWith('#')) fechar(); });
  // tocar = avançar/voltar; segurar = pausar; arrastar para baixo = fechar
  let toque = null;
  dlg.addEventListener('pointerdown', e => { if (e.target.closest('.st-fechar,.st-cta,.st-som')) return; toque = {x: e.clientX, y: e.clientY, t: performance.now()}; pausar(); });
  dlg.addEventListener('pointerup', e => {
    if (!toque) return; const dy = e.clientY - toque.y, dx = e.clientX - toque.x, curto = performance.now() - toque.t < 260; toque = null;
    if (dy > 90 && Math.abs(dy) > Math.abs(dx)){ fechar(); return; }
    if (curto && Math.abs(dx) < 30 && Math.abs(dy) < 30){ const z = e.target.closest('.st-zona'); if (z){ z.classList.contains('st-ant') ? anterior() : proximo(); return; } }
    if (VIEW.pronto) seguir();
  });
  dlg.addEventListener('pointercancel', () => { toque = null; if (VIEW.pronto) seguir(); });
  dlg.querySelectorAll('.st-zona').forEach(z => z.addEventListener('click', e => { if (e.detail === 0){ z.classList.contains('st-ant') ? anterior() : proximo(); } }));   // teclado
  dlg.addEventListener('keydown', e => { if (e.key === 'ArrowRight'){ e.preventDefault(); proximo(); } else if (e.key === 'ArrowLeft'){ e.preventDefault(); anterior(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(); else if (dlg.open && VIEW.pronto) seguir(); });
}
function ligarStatus(){
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-status-grupo]'); if (!b) return;
    if (!VIEW) montarViewer();
    VIEW.abrir(Number(b.dataset.statusGrupo));
  });
}

/* ---------- Fotos trocadas ---------- */
const SRC_ORIG = new WeakMap();
function aplicarFotos(fotos, carregar){
  SLOTS.forEach(s => {
    const img = document.querySelector(`img[data-slot="${s.id}"]`); if (!img) return;
    if (!SRC_ORIG.has(img)) SRC_ORIG.set(img, {src: s.padrao || img.getAttribute('src'), alt: img.alt});
    const f = fotos && fotos[s.id];
    if (!f){
      if (img.dataset.slotV){ const o = SRC_ORIG.get(img); img.src = o.src; img.alt = o.alt; delete img.dataset.slotV; }
      videoNoLugar(img.parentElement, null);
      img.classList.remove('slot-carregando'); return;
    }
    if (s.id === 'abertura') img.setAttribute('data-sabor', '1');
    if (img.dataset.slotV === String(f.v)){ videoNoLugar(img.parentElement, f.video, img.getAttribute('src')); return; }
    if (!f.video) videoNoLugar(img.parentElement, null);
    img.classList.add('slot-carregando');
    const solta = setTimeout(() => img.classList.remove('slot-carregando'), 7000);
    (carregar ? carregar('site-foto-' + s.id, f.v) : Promise.resolve(null)).then(src => {
      if (!src) return;
      img.removeAttribute('srcset'); img.src = src; img.dataset.slotV = String(f.v);
      img.alt = 'Foto do Trindad’s Coffee · ' + s.nome;
      videoNoLugar(img.parentElement, f.video, src);
    }).catch(() => {}).finally(() => { clearTimeout(solta); img.classList.remove('slot-carregando'); });
  });
}

/* ---------- Tudo junto ---------- */
function aplicar(site, carregar){
  site = site || {};
  try { aplicarTopicos(site.topicos, carregar); } catch (e){ console.warn('Site: tópicos', e); }
  try { aplicarTextos(site.textos); } catch (e){ console.warn('Site: textos', e); }
  try { aplicarLayout(site); } catch (e){ console.warn('Site: seções', e); }
  try { aplicarRoda(site.roda, carregar); } catch (e){ console.warn('Site: galeria da Roda', e); }
  try { aplicarFotos(site.fotos, carregar); } catch (e){ console.warn('Site: fotos', e); }
  try { aplicarStatus(site.status, carregar); } catch (e){ console.warn('Site: status', e); }
}

/* Chamado pelo cardapio-live.js. Sem Firebase (db nulo), só aplica o que ficou guardado da última visita. */
export function ligarSite(db, F){
  ligarRodaFoto(); ligarStatus();
  let guardado = null;
  try { guardado = JSON.parse(localStorage.getItem(CACHE) || 'null'); } catch (e) {}
  const IMG = new Map();   // "id|versão" -> promessa da foto (cada foto é baixada uma vez só)
  const carregar = db ? (id, v) => {
    const k = id + '|' + v;
    if (!IMG.has(k)) IMG.set(k, (async () => {
      const ref = F.doc(db, 'config', id);
      let s = null;
      try { s = await F.getDocFromCache(ref); if (!s.exists() || s.data().v !== v) s = null; } catch (e) { s = null; }
      if (!s) s = await F.getDoc(ref);
      const d = s.exists() ? s.data() : null;
      return d && d.img ? d.img : null;
    })().catch(e => { IMG.delete(k); throw e; }));
    return IMG.get(k);
  } : null;
  if (guardado) aplicar(guardado, carregar);
  if (!db) return;
  F.onSnapshot(F.doc(db, 'config', 'site'), s => {
    const site = s.exists() ? s.data() : {}; delete site.atualizadoEm;
    aplicar(site, carregar);
    try { localStorage.setItem(CACHE, JSON.stringify(site)); } catch (e) {}
  }, e => console.warn('Site ao vivo:', e && e.code));
}
