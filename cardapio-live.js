/* Trindad's Coffee · ligação do cardápio com o painel do dono (painel.html), dez/2026.
   O site lê do Firebase o que o dono muda no painel:
   - itens do cardápio (preço, nome, textos, "esgotado hoje", itens escondidos e pratos novos);
   - novidade do topo, nota do Google, tema de Natal e cupom ligado/desligado;
   - mural de momentos (fotos de clientes aprovadas pelo dono);
   - configurações do site da aba "Site" do painel (fotos, seções, textos, tópicos e galeria da Roda), em site-ao-vivo.js.
   E envia para o Firebase a foto que o cliente compartilha na galeria, gerando um cupom único de 10%.
   Se o Firebase não responder, o site continua exatamente como está no index.html. */

const V = '10.12.2';
const CACHE = 'trindads-live-v1';
const CUPOM_SALVO = 'trindads-cupom-v3';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ms = x => !x ? 0 : typeof x === 'number' ? x : x.toMillis ? x.toMillis() : x.seconds ? x.seconds * 1000 : 0;
const hoje = () => new Date().toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit', year:'numeric'});
const g = name => { try { return (0, eval)(name); } catch (e) { return undefined; } }; // lê as variáveis do script do cardápio (items, setMenu…)

let cupomAtivo = true;
let BASE = null;
let SITE_MOD = null;          // site-ao-vivo.js (vídeos, configurações do site)
const VIDEOS = {};            // id do item do cardápio -> vídeo enviado pelo painel

/* ---------- Novidade do topo, nota do Google, Natal e cupom ---------- */
function aplicarConfig(c){
  if (!c) return;
  const n = c.novidade, sec = document.getElementById('novidade');
  if (n && sec){
    sec.hidden = n.ativo === false;
    const em = (sel, fn) => { const el = sec.querySelector(sel); if (el) fn(el); };
    if (n.etiqueta) em('.eyebrow', el => el.textContent = '✦ ' + String(n.etiqueta).toUpperCase());
    if (n.titulo) em('h2', el => el.innerHTML = esc(n.titulo) + (n.destaque ? ' <em>' + esc(n.destaque) + '</em>' : ''));
    if (n.descricao) em('.novidade-desc', el => el.textContent = n.descricao);
    if (n.extra != null) em('.novidade-extra', el => { el.hidden = !n.extra; el.innerHTML = '<span aria-hidden="true">+</span> ' + esc(n.extra); });
    if (n.selo != null) em('.novidade-selo', el => { el.hidden = !n.selo; el.innerHTML = esc(n.selo) + (n.seloSub ? '<i>' + esc(n.seloSub) + '</i>' : ''); });
    if (n.foto) em('.novidade-foto img', el => { if (el.getAttribute('src') !== n.foto) el.src = n.foto; el.alt = [n.titulo, n.destaque].filter(Boolean).join(' '); });
    if (SITE_MOD) SITE_MOD.videoNoLugar(sec.querySelector('.novidade-foto'), n.video, n.foto || null);   // vídeo da novidade, por cima da foto
  }
  const gg = c.google;
  if (gg && gg.nota){
    const total = (Number(gg.total) || 0).toLocaleString('pt-BR');
    document.querySelectorAll('.nota-num,.avaliar-num').forEach(el => el.textContent = gg.nota);
    document.querySelectorAll('.nota-txt').forEach(el => el.textContent = 'no Google · ' + total + ' avaliações');
    document.querySelectorAll('.avaliar-qtd').forEach(el => el.textContent = total + ' avaliações no Google');
    const a = $('.nota-google'); if (a) a.setAttribute('aria-label', `Nota ${gg.nota} de 5 no Google, com ${total} avaliações. Ver no Google`);
  }
  if (typeof c.natal === 'boolean') document.documentElement.classList.toggle('natal', c.natal);
  cupomAtivo = !(c.cupom && c.cupom.ativo === false);
  document.querySelectorAll('.cupom-chamada,.cupom-aviso,.mural-enviar-cupom').forEach(el => el.hidden = !cupomAtivo);
}

/* ---------- Cardápio: preços, textos, esgotados, escondidos e pratos novos ---------- */
function marcarItens(){
  const items = g('items'); if (!items) return;
  document.querySelectorAll('#menu-items .menu-item[data-item]').forEach(btn => {
    const it = items.find(x => x.id === btn.dataset.item); if (!it) return;
    btn.classList.toggle('esgotado', !!it.esgotado);
    const t = btn.querySelector('.item-title'); if (!t) return;
    if (it.esgotado && !t.querySelector('.esgotado-tag')) t.insertAdjacentHTML('beforeend', '<span class="esgotado-tag">Esgotado hoje</span>');
    if (it.novo && !t.querySelector('.novo-tag')) t.insertAdjacentHTML('beforeend', '<span class="novo-tag">Novo</span>');
  });
}
function envolverSetMenu(){
  const original = g('setMenu'); if (typeof original !== 'function' || original.__live) return;
  const novo = function(tab){ original(tab); marcarItens(); };
  novo.__live = true; window.setMenu = novo;
  // aviso de esgotado também na janela de detalhes do item
  document.addEventListener('click', e => {
    const tr = e.target.closest('[data-item]'); if (!tr) return;
    const it = (g('items') || []).find(x => x.id === tr.dataset.item); if (!it || !it.esgotado) return;
    const d = document.getElementById('detail-description');
    if (d && !d.textContent.startsWith('Esgotado hoje')) d.textContent = 'Esgotado hoje · ' + d.textContent;
  });
}
function aplicarCardapio(docs){
  const items = g('items'), setMenu = g('setMenu'), tabs = g('tabs'), cats = g('categoryNames'), fotos = g('menuPhotos');
  if (!items || typeof setMenu !== 'function' || !tabs) return;
  if (!BASE) BASE = items.map(x => ({...x}));
  const ov = {}; docs.forEach(d => ov[d.id] = d);
  Object.keys(VIDEOS).forEach(k => delete VIDEOS[k]);
  const novos = docs.filter(d => d.novo && !d.oculto).sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm)).map(d => {
    const key = 'fs_' + d.id; if (d.foto && fotos) fotos[key] = d.foto;
    if (d.video) VIDEOS['fs-' + d.id] = d.video;
    return {id:'fs-' + d.id, category:d.categoria || 'doces', name:d.nome || '', price:d.preco || '', desc:d.desc || '', tag:'NOVIDADE · CARDÁPIO OFICIAL',
      detail:d.detalhe || d.desc || '', pair:'Consulte as experiências e harmonizações da casa.', img:d.foto ? key : '', esgotado:!!d.esgotado, novo:true};
  });
  const base = BASE.filter(b => !(ov[b.id] && ov[b.id].oculto)).map(b => {
    const o = ov[b.id]; if (!o) return {...b};
    let img = b.img;
    if (o.foto && fotos){ img = 'ov_' + b.id; fotos[img] = o.foto; }   // foto nova do prato, enviada pelo painel
    if (o.video) VIDEOS[String(b.id)] = o.video;
    return {...b, img, name:o.nome || b.name, price:o.preco || b.price, desc:o.desc != null ? o.desc : b.desc, detail:o.detalhe || b.detail, esgotado:!!o.esgotado};
  });
  items.length = 0;
  const ordem = cats ? Object.keys(cats) : [...new Set(base.map(b => b.category))];
  ordem.forEach(cat => items.push(...novos.filter(n => n.category === cat), ...base.filter(b => b.category === cat)));
  items.push(...base.filter(b => !ordem.includes(b.category)));
  const ativa = tabs.find(b => b.getAttribute('aria-selected') === 'true') || tabs[0];
  if (ativa) (window.setMenu || setMenu)(ativa);
}

/* ---------- Vídeo do mural: toca sem som no card; ao tocar, abre em tela cheia com som ---------- */
function ligarVideoDoMural(){
  const abrir = card => { const v = card.querySelector('video.midia-video'); if (v && SITE_MOD) SITE_MOD.abrirVideo(v.getAttribute('src'), v.getAttribute('poster'), card.querySelector('strong')?.textContent || 'Momento à mesa'); };
  document.addEventListener('click', e => { const c = e.target.closest('.social-card.tem-video'); if (c) abrir(c); });
  document.addEventListener('keydown', e => { const c = e.target.closest && e.target.closest('.social-card.tem-video'); if (c && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); abrir(c); } });
}

/* ---------- Vídeo do prato: aparece no detalhe, no lugar da foto ---------- */
function ligarVideoDoPrato(){
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-item]'); if (!t) return;
    setTimeout(() => {
      const fig = document.getElementById('detail-figure'), img = document.getElementById('detail-img'); if (!fig || !img) return;
      let v = fig.querySelector('video.detail-video');
      const vid = VIDEOS[t.dataset.item], url = vid && SITE_MOD && SITE_MOD.urlVideo(vid.url);
      if (!url){ if (v){ v.pause(); v.remove(); } fig.classList.remove('com-video'); return; }
      if (!v){
        v = document.createElement('video'); v.className = 'detail-video';
        v.controls = true; v.loop = true; v.muted = true; v.playsInline = true; ['playsinline', 'muted'].forEach(a => v.setAttribute(a, ''));
        fig.insertBefore(v, img);
      }
      v.setAttribute('poster', img.getAttribute('src') || '');
      if (v.getAttribute('src') !== url) v.src = url;
      fig.classList.add('com-video'); fig.hidden = false;
      const aguarda = document.getElementById('detail-awaiting'); if (aguarda) aguarda.hidden = true;
      const p = v.play(); if (p) p.catch(() => {});
    }, 40);
  });
  const dlg = document.getElementById('item-dialog');
  if (dlg) dlg.addEventListener('close', () => dlg.querySelectorAll('video').forEach(v => v.pause()));
}

/* ---------- Mural de momentos (fotos aprovadas pelo dono) ---------- */
function aplicarMural(lista){
  const grid = $('.social-cards'); if (!grid) return;
  grid.querySelectorAll('.do-cliente').forEach(el => el.remove());
  const fotos = lista.filter(f => f.img).sort((a, b) => ms(b.em) - ms(a.em)).slice(0, 6);
  const ilustrativas = [...grid.querySelectorAll('.social-card:not(.do-cliente)')];
  ilustrativas.forEach((el, i) => el.hidden = i < fotos.length);
  const curta = t => { t = String(t || '').replace(/#\S+/g, '').trim(); return t.length > 70 ? t.slice(0, 68).trim() + '…' : t; };
  [...fotos].reverse().forEach((f, k) => {
    const i = fotos.length - 1 - k;
    const fig = document.createElement('figure');
    fig.className = 'social-card do-cliente' + (i % 2 ? ' social-card-second' : '');
    const quando = f.em ? ' · ' + new Date(ms(f.em)).toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit'}) : '';
    const temVideo = !!(f.video && SITE_MOD && SITE_MOD.urlVideo(f.video.url));
    if (temVideo){ fig.classList.add('tem-video'); fig.tabIndex = 0; fig.setAttribute('role', 'button'); fig.setAttribute('aria-label', 'Ver o vídeo: ' + (curta(f.legenda) || 'um momento à mesa')); }
    fig.innerHTML = `<div class="photo natural-photo"><img alt="${esc(f.legenda ? 'Momento de cliente: ' + curta(f.legenda) : 'Momento enviado por cliente da Trindad’s')}" loading="lazy" src="${esc(f.img)}"></div>`
      + `<figcaption><span aria-hidden="true" class="social-avatar">✦</span><span><strong>${esc(curta(f.legenda) || 'Um momento à mesa')}</strong><small>${f.casa ? 'Trindad’s Coffee' : 'Enviado por um cliente'}${quando}</small></span></figcaption>`;
    grid.insertBefore(fig, grid.firstChild);
    if (temVideo) SITE_MOD.videoNoLugar(fig.querySelector('.photo'), f.video, f.img);
  });
  grid.classList.toggle('mural-vivo', fotos.length > 0);
}

/* ---------- Envio da foto + cupom único de 10% ---------- */
async function comprimir(file, max = 720, q = .72, limite = 260000){
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    let lado = max, qual = q, out = '';
    for (let k = 0; k < 6; k++){
      const r = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * r); c.height = Math.round(img.naturalHeight * r);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      out = c.toDataURL('image/jpeg', qual);
      if (out.length <= limite) return out;
      lado = Math.round(lado * .82); qual = Math.max(.55, qual - .06);
    }
    return out;
  } finally { URL.revokeObjectURL(url); }
}
function gerarCodigo(){
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', r = new Uint32Array(6); crypto.getRandomValues(r);
  return 'TRD-' + [...r].map(x => A[x % A.length]).join('');
}
const assinatura = f => [f.name, f.size, f.lastModified].join('|');
function lerCupom(){ try { return JSON.parse(localStorage.getItem(CUPOM_SALVO) || 'null'); } catch (e) { return null; } }
function statusEnvio(txt){
  const p = document.getElementById('share-status'); if (p) p.textContent = txt;
}
/* Vídeo do cliente: capa tirada no celular + arquivo no Firebase Storage (pasta clientes/<uid>) */
const ehVideo = f => !!f && (/^video\//.test(f.type || '') || /\.(mp4|mov|m4v|webm|3gp)$/i.test(f.name || ''));
async function capaDoVideo(file){
  const url = URL.createObjectURL(file), v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.preload = 'auto'; v.src = url;
  const espera = (ev, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('tempo')), ms);
    v.addEventListener(ev, () => { clearTimeout(t); ok(); }, {once: true}); v.addEventListener('error', () => { clearTimeout(t); no(new Error('erro')); }, {once: true}); });
  const desenha = (fonte, w, h) => { let lado = 720, q = .72, out = '';
    for (let k = 0; k < 6; k++){ const r = Math.min(1, lado / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * r); c.height = Math.round(h * r);
      const g = c.getContext('2d'); if (fonte) g.drawImage(fonte, 0, 0, c.width, c.height); else { g.fillStyle = '#195d44'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#e2bd72'; g.font = `${Math.round(c.width / 5)}px Georgia`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('▶', c.width / 2, c.height / 2); }
      out = c.toDataURL('image/jpeg', q); if (out.length <= 260000) return out; lado = Math.round(lado * .82); q = Math.max(.55, q - .06); }
    return out; };
  try {
    await espera('loadedmetadata', 15000);
    const dur = isFinite(v.duration) ? v.duration : 0;
    try { await espera('loadeddata', 8000); v.currentTime = Math.min(0.8, dur * 0.25); await espera('seeked', 5000); } catch (e) {}
    const w = v.videoWidth, h = v.videoHeight;
    return {dur, capa: w && h ? desenha(v, w, h) : desenha(null, 540, 720)};
  } catch (e) { return {dur: 0, capa: desenha(null, 540, 720), semLeitura: true}; }
  finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); }
}
async function ehHevc(file){
  const procura = async b => { const t = new Uint8Array(await b.arrayBuffer());
    for (let i = 0; i < t.length - 3; i++) if (t[i] === 0x68 && ((t[i+1] === 0x76 && t[i+2] === 0x63) || (t[i+1] === 0x65 && t[i+2] === 0x76)) && t[i+3] === 0x31) return true; return false; };
  const n = 4 * 1048576;
  try { return (await procura(file.slice(0, n))) || (file.size > n && await procura(file.slice(Math.max(n, file.size - n)))); } catch (e) { return false; }
}

function ligarEnvio(db, F, auth, A, app){
  const form = document.getElementById('share-form'), input = document.getElementById('moment-photo');
  if (!form || !input) return;
  const botao = form.querySelector('[type=submit]'), rotulo = botao ? botao.innerHTML : '';
  let enviando = false;
  form.addEventListener('submit', () => {
    const file = input.files && input.files[0];
    if (!file || enviando) return;
    const salvo = lerCupom();
    if (salvo && salvo.arquivo === assinatura(file)){
      window.trindadsCupom && window.trindadsCupom.mostrar(salvo);
      statusEnvio('Essa foto já foi enviada. Seu cupom está logo abaixo.'); return;
    }
    enviar(file, (document.getElementById('moment-caption') || {}).value || '');
  });
  window.trindadsEnvioPronto = true;
  async function enviar(file, legenda){
    const video = ehVideo(file), rot = botao ? botao.innerHTML : rotulo;
    enviando = true; if (botao){ botao.disabled = true; botao.textContent = video ? 'Enviando seu vídeo…' : 'Enviando sua foto…'; }
    statusEnvio(video ? 'Preparando seu vídeo…' : 'Enviando sua foto para o mural…');
    try {
      if (!auth.currentUser) await A.signInAnonymously(auth);
      const uid = auth.currentUser.uid;
      const dados = {uid, legenda:String(legenda).trim().slice(0, 300), status:'pendente', criadoEm:F.serverTimestamp()};
      if (video){
        const info = await capaDoVideo(file);
        if (info.dur > 31){ statusEnvio('Seu vídeo passa de 30 segundos. Corte e envie de novo.'); return; }
        if (file.size > 60 * 1048576){ statusEnvio('Esse vídeo é grande demais. Envie um vídeo de até 30 segundos.'); return; }
        let up;
        try {
          const SG = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-storage.js`), st = SG.getStorage(app);
          const ext = ((file.name || '').match(/\.(\w{2,4})$/) || [0, 'mp4'])[1].toLowerCase(), path = `clientes/${uid}/${Date.now().toString(36)}.${ext}`;
          up = await new Promise((ok, no) => {
            const tarefa = SG.uploadBytesResumable(SG.ref(st, path), file, {contentType: file.type || 'video/mp4', cacheControl: 'public, max-age=31536000'});
            tarefa.on('state_changed', s => statusEnvio(`Enviando seu vídeo… ${Math.round(s.bytesTransferred / Math.max(1, s.totalBytes) * 100)}%`), no,
              async () => { try { ok({url: await SG.getDownloadURL(tarefa.snapshot.ref), path}); } catch (e) { no(e); } });
          });
        } catch (e){ console.error(e); statusEnvio('Por enquanto, o envio de vídeo não está disponível. Envie uma foto do seu momento.'); return; }
        dados.img = info.capa; dados.video = {url: up.url, path: up.path, dur: Math.round((info.dur || 0) * 10) / 10};
        if (await ehHevc(file)) dados.hevc = true;
      } else dados.img = await comprimir(file);
      const ref = F.doc(F.collection(db, 'fotos'));
      await F.setDoc(ref, dados);
      if (cupomAtivo){
        let codigo = null, erro = null;
        for (let k = 0; k < 4 && !codigo; k++){
          const c = gerarCodigo();
          try { await F.setDoc(F.doc(db, 'cupons', c), {codigo:c, uid, fotoId:ref.id, percentual:10, usado:false, criadoEm:F.serverTimestamp()}); codigo = c; }
          catch (e){ erro = e; }
        }
        if (!codigo) throw erro;
        const dados = {codigo, data:hoje(), arquivo:assinatura(file)};
        try { localStorage.setItem(CUPOM_SALVO, JSON.stringify(dados)); } catch (e) {}
        window.trindadsCupom && window.trindadsCupom.mostrar(dados);
      }
      statusEnvio(video ? 'Vídeo enviado! Ele aparece no mural assim que a casa aprovar.' : 'Foto enviada! Ela aparece no mural assim que a casa aprovar.');
    } catch (e){
      console.error(e); statusEnvio(video ? 'Não foi possível enviar seu vídeo agora. Confira a internet e tente de novo.' : 'Não foi possível enviar sua foto agora. Confira a internet e tente de novo.');
    } finally { enviando = false; if (botao){ botao.disabled = false; botao.innerHTML = rot; } }
  }
}

/* ---------- Início ---------- */
function guardar(parte, valor){
  try { const c = JSON.parse(localStorage.getItem(CACHE) || '{}'); c[parte] = valor; localStorage.setItem(CACHE, JSON.stringify(c)); } catch (e) {}
}
async function iniciar(){
  if (document.readyState === 'loading') await new Promise(r => document.addEventListener('DOMContentLoaded', r, {once:true}));
  envolverSetMenu();
  let site = null;
  try { site = await import('./site-ao-vivo.js'); SITE_MOD = site; ligarVideoDoPrato(); ligarVideoDoMural(); } catch (e) { console.warn('Configurações do site indisponíveis.', e); }
  // aplica na hora o que veio do painel na última visita (sem esperar a internet)
  try { const c = JSON.parse(localStorage.getItem(CACHE) || 'null'); if (c){ if (c.config) aplicarConfig(c.config); if (c.cardapio) aplicarCardapio(c.cardapio); } } catch (e) {}

  let cfg = null;
  try { cfg = (await import('./firebase-config.js')).FIREBASE_CONFIG; } catch (e) { site && site.ligarSite(null); return; }
  let F, A, app;
  try {
    const { initializeApp } = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`);
    A = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`);
    F = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`);
    app = initializeApp(cfg);
  } catch (e){ console.warn('Firebase indisponível: o cardápio segue como está no arquivo.', e); site && site.ligarSite(null); return; }
  // guarda no aparelho o que já veio do Firebase (fotos do site inclusive): na próxima visita abre na hora
  let db;
  try { db = F.initializeFirestore(app, {localCache: F.persistentLocalCache({tabManager: F.persistentMultipleTabManager()})}); }
  catch (e) { db = F.getFirestore(app); }
  const auth = A.getAuth(app);
  if (site) try { site.ligarSite(db, F); } catch (e) { console.warn('Configurações do site:', e); }
  const aviso = e => console.warn('Cardápio ao vivo:', e && e.code);

  F.onSnapshot(F.doc(db, 'config', 'cardapio'), s => {
    const c = s.exists() ? s.data() : {}; delete c.atualizadoEm;
    aplicarConfig(c); const leve = JSON.parse(JSON.stringify(c)); if (leve.novidade && leve.novidade.foto && leve.novidade.foto.length > 300000) delete leve.novidade.foto; guardar('config', leve);
  }, aviso);
  F.onSnapshot(F.collection(db, 'cardapio'), s => {
    const docs = s.docs.map(d => { const x = {id:d.id, ...d.data()}; x.criadoEm = ms(x.criadoEm); delete x.atualizadoEm; return x; });
    aplicarCardapio(docs); guardar('cardapio', docs.map(d => { const {foto, ...resto} = d; return resto; }));
  }, aviso);
  F.onSnapshot(F.query(F.collection(db, 'mural'), F.limit(40)), s => aplicarMural(s.docs.map(d => ({id:d.id, ...d.data()}))), aviso);
  ligarEnvio(db, F, auth, A, app);
}
iniciar();
