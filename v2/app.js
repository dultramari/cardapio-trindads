/* Trindad's Coffee 2.0 · cardápio, busca, Minha mesa, mural e janelas.
   items, menuPhotos, categoryNames, tabs e setMenu ficam globais: é por eles que o painel da dona (cardapio-live.js) muda preços, fotos e "esgotado hoje". */
const panel = document.querySelector('#menu-items');
const tabs = [...document.querySelectorAll('[data-category]')];
function setMenu(tab){
  tabs.forEach(b => { const on = b === tab; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  panel.setAttribute('aria-labelledby', tab.id); window.TR && TR.lista(tab.dataset.category);
}
window.TR = (() => {
  const $ = i => document.getElementById(i), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const num = p => { const v = parseFloat(String(p || '').replace(/\./g, '').replace(',', '.')); return isFinite(v) ? v : 0; };
  const reais = v => 'R$\u00a0' + v.toFixed(2).replace('.', ',');
  const acha = id => items.find(x => x.id === String(id)), fotoDe = it => it.img && menuPhotos[it.img];
  const fig = it => fotoDe(it) ? `<span class="fig" style="--f:${fundoDe(it)}"><img src="${esc(fotoDe(it))}" alt="" loading="lazy"></span>` : `<span class="fig" style="--f:${fundoDe(it)}">${desenho(it)}</span>`;
  const preco = it => it.price ? 'R$\u00a0' + esc(it.price) : 'Preço a confirmar';
  let tav; const avisa = t => { $('av').textContent = t; $('av').classList.add('on'); clearTimeout(tav); tav = setTimeout(() => $('av').classList.remove('on'), 2300); };

  /* ---------- lista ---------- */
  const marcas = it => (it.esgotado ? '<span class="esgotado-tag">Esgotado hoje</span>' : '') + (it.novo ? '<span class="novo-tag">Novo</span>' : '');
  const mais = it => `<button type="button" class="mais${mesa[it.id] ? ' tem' : ''}" data-mais="${esc(it.id)}" aria-label="Pôr ${esc(it.name)} na minha mesa">${mesa[it.id] || '+'}</button>`;
  const botao = (it, dentro) => `<button type="button" aria-label="${esc(it.name)}, ${it.price ? esc(it.price) + ' reais' : 'preço a confirmar'}${it.esgotado ? ', esgotado hoje' : ''}" class="menu-item${it.esgotado ? ' esgotado' : ''}" data-item="${esc(it.id)}">${dentro}</button>`;
  /* achados da busca: miniatura, nome, uma linha e preço */
  const linha = it => `<div class="linha">${botao(it, `${fig(it)}<span class="txt"><span class="item-title">${esc(it.name)}${marcas(it)}</span><span class="item-desc">${esc(it.desc || it.detail)}</span><span class="preco">${preco(it)}</span></span>`)}${mais(it)}</div>`;
  /* na prateleira o título já diz o que é: "Croissant Pistache" vira "Pistache" na etiqueta */
  const CURTO = {'Espressos': /^Espresso /, 'Croissants': /^Croissant (Trindad.s )?/, 'Pão de queijo': /^Pão de Queijo /, 'Harmonias: pão de queijo e café': /^Harmonia /, 'Mistos com café': /^Misto /, 'Tapiocas': /^Tapioca /, 'Cookies': /^Cookie /, 'Bolinho de chuva': /^Bolinho de Chuva /, 'Bolos': /^Bolo (de )?/, 'Macarons': /^Macaron · /, 'Gelato': /^Gelato · /, 'Açaí batido': /^Extra Açaí · |^Açaí /, 'Açaí no bowl': /^Extra · /, 'Sucos no copo': /^Suco de | · copo$/g, 'Sucos na jarra': /^Suco de | · jarra$/g, 'Milk shakes': /^Milk Shake /, 'Vitaminas': /^Vitamina (de )?/, 'Para completar a bebida': /^Extra · /, 'Brunch': /^Brunch /};
  const curto = it => { const g = GRUPO_DE[it.id], r = g && CURTO[g.t]; let n = it.name.replace(/^Trindad.s /, ''); if (r) n = it.name.replace(r, '').trim() || it.name; return (/^Extra/.test(it.name) ? '+ ' : '') + n[0].toUpperCase() + n.slice(1); };
  /* prateleira: o produto em cima da tábua, a etiqueta de preço pendurada nela */
  const peca = it => `<div class="peca">${botao(it, `<span class="obj${fotoDe(it) ? ' retrato' : ''}">${fotoDe(it) ? `<img src="${esc(fotoDe(it))}" alt="" loading="lazy">` : desenho(it)}</span><span class="etq"><span class="item-title">${esc(curto(it))}${marcas(it)}</span><span class="preco">${it.price ? '<small>R$</small>\u00a0' + esc(it.price) : 'A confirmar'}</span></span>`)}${mais(it)}</div>`;
  /* lista: só nome e preço, para bater o olho */
  const nota = it => `<div class="nota">${botao(it, `<span class="item-title">${esc(it.name)}${marcas(it)}</span><span class="preco">${it.price ? esc(it.price) : 'a confirmar'}</span>`)}${mais(it)}</div>`;
  let modo = 'est'; try { modo = localStorage.getItem('trindads-modo') === 'lis' ? 'lis' : 'est'; } catch (e) {}
  function lista(cat){
    if (busca) return achados();
    const doCat = items.filter(i => i.category === cat), usados = new Set(), g = (GRUPOS[cat] || []).map(([t, f, ids]) => { const its = ids.map(acha).filter(i => i && i.category === cat); its.forEach(i => usados.add(i.id)); return [t, FUNDOS[f], its]; });
    const resto = doCat.filter(i => !usados.has(i.id)); if (resto.length) g.unshift([resto.some(i => i.novo) ? 'Novidades' : 'Mais opções', FUNDOS.verde, resto]);
    /* em cada prateleira, quem tem foto real fica na frente e o esgotado vai para o fim */
    const ordem = its => [...its].sort((a, b) => !!a.esgotado - !!b.esgotado || !!b.novo - !!a.novo || !!fotoDe(b) - !!fotoDe(a)); panel.className = modo;
    panel.innerHTML = g.filter(x => x[2].length).map(([t, , its], i) => modo === 'est' ? `<section class="prat"><h3>${t}<small>${its.length}</small></h3><div class="fila">${ordem(its).map(peca).join('')}</div></section>` : `<section class="folheto"><h3>${t}</h3>${its.map(nota).join('')}</section>`).join('');
    daCasa(); agora(); document.dispatchEvent(new Event('trindads:itens'));
  }
  const pintaModo = () => $$('[data-modo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.modo === modo)); pintaModo();
  $$('[data-modo]').forEach(b => b.onclick = () => { modo = b.dataset.modo; try { localStorage.setItem('trindads-modo', modo); } catch (e) {} pintaModo(); limpaBusca(); lista(tabs.find(t => t.getAttribute('aria-selected') === 'true').dataset.category); });
  tabs.forEach((b, i) => { b.addEventListener('click', () => { limpaBusca(); setMenu(b); topoLista(); }); b.addEventListener('keydown', e => { if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return; e.preventDefault(); const n = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length; tabs[n].click(); tabs[n].focus(); }); });
  const topoLista = () => { const y = panel.getBoundingClientRect().top; if (y < 60) scrollTo({top: scrollY + y - $('ferr').offsetHeight, behavior: 'auto'}); };
  const vaiCat = c => { limpaBusca(); setMenu(tabs.find(x => x.dataset.category === c) || tabs[0]); $('ferr').scrollIntoView({behavior: calmo ? 'auto' : 'smooth', block: 'start'}); };

  /* ---------- busca que entende frase ---------- */
  const lim = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const CAFE = /espresso|cafe|cappuccino|mocha|latte\b|macchiato|tiramis|frappe/, CHOCO = /choco|nutella|brownie|ganache|mocha|brigadeiro|tartufo|petit|prestigio/, CARNE = /pernil|carne|frango|presunto|misto|bacon/;
  const temCafe = i => i.category === 'cafes' ? !['13', '27'].includes(i.id) : CAFE.test(lim(i.name + ' ' + i.detail));
  const frio = i => { const r = RECEITAS[i.id]; return r ? !!r.frio : /gelad|gelato|sorvete|acai|suco|shake|vitamina|tartufo/.test(lim(i.name + ' ' + i.detail)); }, quente = i => { const r = RECEITAS[i.id]; return r ? !!r.quente : /quente|na hora|na chapa|petit/.test(lim(i.name + ' ' + i.detail)); };
  const doce = i => i.category === 'doces' || /shake|doce|goiabada|romeu|acai|caramelo|choco|nutella|marshmallow|pistache|caldo de cana/.test(lim(i.name + ' ' + i.detail)), salgado = i => i.category === 'padaria' && !/doce|romeu|nutella|chocolate|pistache|tradicional$/.test(lim(i.name)) || CARNE.test(lim(i.name));
  const REGRAS = [
    [/\bsem cafe\b/, 'sem café', i => !temCafe(i)], [/\b(gelad\w*|fri[oa]s?|refresc\w*|calor)\b/, 'gelado', frio], [/\b(quent\w*|esquent\w*)\b/, 'quente', quente], [/\b(doces?|docinho|sobremesas?)\b/, 'doce', doce], [/\b(salgad\w*)\b/, 'salgado', salgado],
    [/\bchoco\w*\b/, 'chocolate', i => CHOCO.test(lim(i.name + ' ' + i.detail))], [/\b(com cafe|cafes?|cafezinho)\b/, 'com café', temCafe], [/\b(fom\w*|almo\w*|lanche\w*|comer|comida)\b/, 'para comer', i => i.category === 'padaria' || i.category === 'brunch'], [/\b(bebidas?|beber|sede)\b/, 'para beber', i => i.category === 'cafes' || i.category === 'bebidas'],
    [/\b(dividir|compartilhar|familia|dois|casal|galera|amigos)\b/, 'para dividir', i => i.category !== 'cafes' && /jarra|caixa|duplo|familia|8 unidades/.test(lim(i.name + ' ' + i.desc))], [/\b(combo\w*|combina\w*)\b/, 'combinado', i => COMBOS[i.id] || /^harmonia|\+/.test(lim(i.name)) || i.id === '157']];
  const LIXO = new Set('algo alguma coisa um uma uns umas de da do das dos e ou com para pra por que quero queria tem tenha mais bem muito me eu o a os as no na em ate menos reais real r r$ max maximo no barato barata baratinho'.split(' '));
  let busca = '';
  function entende(q){
    let t = ' ' + lim(q) + ' '; const f = [], eti = []; let ordem = null, m = t.match(/(?:ate|menos de|abaixo de|no maximo|max\w*|por)\s*(?:r\$)?\s*(\d+(?:[.,]\d+)?)/) || t.match(/(?:r\$)\s*(\d+(?:[.,]\d+)?)/);
    if (m){ const v = num(m[1].replace('.', ',')); f.push(i => num(i.price) > 0 && num(i.price) <= v); eti.push('até R$ ' + String(v).replace('.', ',')); t = t.replace(m[0], ' '); ordem = 'caro'; }
    if (/\bbarat\w*|economic\w*/.test(t)){ ordem = 'barato'; eti.push('mais em conta'); t = t.replace(/\bbarat\w*|economic\w*/g, ' '); }
    REGRAS.forEach(([re, n, fn]) => { if (re.test(t)){ f.push(fn); eti.push(n); t = t.replace(new RegExp(re.source, 'g'), ' '); } });
    const p = t.split(/[^a-z0-9]+/).filter(w => w.length > 1 && !LIXO.has(w));
    let r = items.filter(i => f.every(x => x(i)) && !/^extra/i.test(i.name) || (p.length && !f.length && /^extra/i.test(i.name)));
    if (p.length) r = r.map(i => { const n = lim(i.name), d = lim([i.detail, i.desc, categoryNames[i.category], (GRUPO_DE[i.id] || {}).t].join(' ')); let s = 0; for (const w of p){ const k = w.length > 4 ? w.replace(/(s|es)$/, '') : w; if (n.includes(k)) s += 3; else if (d.includes(k)) s += 1; else return null; } return [i, s]; }).filter(Boolean).sort((a, b) => b[1] - a[1]).map(x => x[0]);
    if (ordem === 'barato') r.sort((a, b) => num(a.price) - num(b.price));
    r.sort((a, b) => !!a.esgotado - !!b.esgotado); return {r, eti: [...eti, ...p]};
  }
  function achados(){
    const {r, eti} = entende(busca); document.body.classList.add('buscando'); $('achou').hidden = false;
    $('achou').innerHTML = `<b>${r.length} ${r.length === 1 ? 'opção' : 'opções'}</b>${eti.map(e => `<i>${esc(e)}</i>`).join('')}<button class="lk" type="button" data-limpa>Limpar</button>`;
    panel.className = 'ach'; panel.innerHTML = r.length ? `<div class="linhas" style="margin-top:14px">${r.slice(0, 40).map(linha).join('')}</div>` : `<div class="vazio"><h3>Nada com essa combinação</h3><p>Tente tirar uma palavra ou aumentar o valor. Exemplos: “croissant doce”, “gelado sem café”, “até 20 reais”.</p></div>`;
  }
  function limpaBusca(){ if (!busca && !$('busca').value) return; busca = ''; $('busca').value = ''; $('achou').hidden = true; document.body.classList.remove('buscando'); }
  let tb; $('busca').addEventListener('input', () => { clearTimeout(tb); tb = setTimeout(procura, 140); });
  function procura(){ busca = $('busca').value.trim(); if (busca) achados(); else { $('achou').hidden = true; document.body.classList.remove('buscando'); lista(tabs.find(t => t.getAttribute('aria-selected') === 'true').dataset.category); } }
  $('busca-form').addEventListener('submit', e => { e.preventDefault(); clearTimeout(tb); procura(); $('busca').blur(); topoLista(); });
  const EX = ['gelado e doce até 25', 'croissant com chocolate', 'quente sem café', 'para dividir em família', 'salgado até 30']; let ex = 0; if (!calmo) setInterval(() => { if (!document.hidden) $('busca').placeholder = EX[ex = (ex + 1) % EX.length]; }, 3600);
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR && !/claude/.test(location.hostname) && self === top){ const mic = $('mic'); mic.hidden = false; let rec = null; mic.onclick = () => { if (rec){ rec.stop(); return; } rec = new SR(); rec.lang = 'pt-BR'; rec.interimResults = true; mic.classList.add('on'); $('busca').placeholder = 'Pode falar…'; rec.onresult = e => { $('busca').value = [...e.results].map(r => r[0].transcript).join(''); procura(); }; rec.onerror = e => { if (e.error !== 'aborted') avisa(e.error === 'not-allowed' ? 'Libere o microfone para buscar por voz.' : 'Não ouvi direito. Tente de novo.'); }; rec.onend = () => { rec = null; mic.classList.remove('on'); }; rec.start(); }; }

  /* ---------- sugestão para a hora, em São Paulo ---------- */
  function agora(){
    const h = +new Intl.DateTimeFormat('en-US', {timeZone: 'America/Sao_Paulo', hour: 'numeric', hourCycle: 'h23'}).format(new Date()), [oi, ids] = h < 5 ? ['Para a próxima visita', ['25', '51', '139']] : h < 11 ? ['Bom dia. Para começar:', ['102', '9', '209', '101']] : h < 14 ? ['Hora do almoço. Que tal:', ['53', '107', '113', '175']] : h < 18 ? ['Boa tarde. Para a pausa:', ['18', '51', '158', '163']] : ['Boa noite. Para fechar o dia:', ['27', '139', '160', '24']];
    const its = ids.map(acha).filter(i => i && !i.esgotado); $('agora').hidden = !its.length; $('agora').innerHTML = `<h3>${oi}</h3><div>${its.map(i => `<button type="button" data-item="${esc(i.id)}">${fig(i)}<span>${esc(i.name)}<small>${preco(i)}</small></span></button>`).join('')}</div>`;
  }
  /* o que só tem aqui: itens que levam o nome da casa */
  function daCasa(){ const its = items.filter(i => /trindad/i.test(i.name)).slice(0, 6), C = ['#6b3216', '#195d44', '#2a1710', '#0f3f2e', '#6b3216', '#195d44'];
    $('da-casa').innerHTML = its.map((i, k) => `<button type="button" class="casa-c" data-item="${esc(i.id)}" style="--f:${C[k % 6]}"><span class="t"><h3>${esc(i.name.replace(/Trindad.s\s*/i, ''))}</h3><p>${esc(i.desc || i.detail)}</p><b>${i.esgotado ? 'Esgotado hoje' : preco(i)}</b></span>${fotoDe(i) ? `<img src="${esc(fotoDe(i))}" alt="" loading="lazy">` : desenho(i)}</button>`).join(''); }

  /* ---------- detalhe: foto real ou desenho ---------- */
  const det = $('item-dialog'); let atual = null, volta = null;
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-item]'); if (!t) return; const it = acha(t.dataset.item); if (!it) return; atual = it; if (!det.open) volta = t;
    const foto = fotoDe(it), cor = fundoDe(it), rec = RECEITAS[it.id]; $('det-topo').style.setProperty('--f', cor); $('detail-category').textContent = (GRUPO_DE[it.id] || {}).t || categoryNames[it.category]; $('detail-title').textContent = it.name; $('detail-description').textContent = it.detail || it.desc; $('det-preco').textContent = it.price ? 'R$ ' + it.price : 'A confirmar';
    $('detail-awaiting').hidden = true; $('detail-figure').hidden = !foto; if (foto){ $('detail-img').src = foto; $('detail-img').alt = it.name + ', foto da Trindad’s Coffee'; } else { $('detail-img').removeAttribute('src'); $('detail-img').alt = ''; }
    $('det-des').innerHTML = desenho(it); const cam = rec ? rec.camadas.filter(c => c[0]) : []; $('det-cam').innerHTML = cam.map(c => `<li style="--k:${c[1]}">${esc(c[0])}</li>`).join('');
    $('det-mais').disabled = !!it.esgotado; botaoMesa(); const par = (COMPANHIA[it.category] || []).map(acha).filter(i => i && i.id !== it.id && !i.esgotado), k = [...it.id].reduce((a, c) => a + c.charCodeAt(0), 0), dois = par.length ? [par[k % par.length], par[(k + 2) % par.length]].filter((x, i, a) => a.indexOf(x) === i) : [];
    $('detail-pairing').innerHTML = dois.map(i => `<button type="button" class="mini" data-item="${esc(i.id)}">${fig(i)}<span>${esc(i.name)}</span><b>${preco(i)}</b></button>`).join('');
    if (!det.open) det.showModal(); det.scrollTop = 0; $$('.det-corpo').forEach(x => x.scrollTop = 0);
  });
  det.addEventListener('close', () => { if (volta && volta.isConnected) volta.focus({preventScroll: true}); });
  const botaoMesa = () => { if (atual) $('det-mais').textContent = atual.esgotado ? 'Esgotado hoje' : mesa[atual.id] ? `Mais um (${mesa[atual.id]})` : 'Pôr na mesa'; };
  $('det-mais').onclick = () => { if (atual) poe(atual.id); };

  /* ---------- Minha mesa ---------- */
  const mesa = (() => { try { const m = JSON.parse(localStorage.getItem('trindads-mesa') || 'null'); return m && Date.now() - m.em < 8 * 3600e3 ? m.itens : {}; } catch (e){ return {}; } })(); let pessoas = 1;
  const guarda = () => { try { localStorage.setItem('trindads-mesa', JSON.stringify({em: Date.now(), itens: mesa})); } catch (e) {} };
  function conta(){ const n = Object.values(mesa).reduce((a, b) => a + b, 0); $$('[data-qtd]').forEach(b => { b.hidden = !n; b.textContent = n; }); $$('[data-abre-mesa]').forEach(b => b.setAttribute('aria-label', `Minha mesa, ${n} ${n === 1 ? 'item' : 'itens'}`)); $$('.mais').forEach(b => { const q = mesa[b.dataset.mais]; b.classList.toggle('tem', !!q); b.textContent = q || '+'; }); botaoMesa(); }
  function poe(id, q = 1){ const it = acha(id); if (!it) return; mesa[id] = (mesa[id] || 0) + q; if (mesa[id] < 1) delete mesa[id]; guarda(); conta(); if (q > 0){ avisa(it.name + ' na sua mesa'); $$('.bt-mesa,.mobile-bar [data-abre-mesa]').forEach(b => { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }); } }
  const naMesa = () => Object.keys(mesa).map(id => [acha(id), mesa[id]]).filter(x => x[0]);
  /* o combo certo: se o que está na mesa existe no cardápio como combinado mais barato, avisa */
  function troca(){ let melhor = null; for (const id in COMBOS){ const c = acha(id), p = COMBOS[id].map(acha); if (!c || c.esgotado || p.some(x => !x || !mesa[x.id])) continue; const d = p.reduce((a, x) => a + num(x.price), 0) - num(c.price); if (d > .009 && (!melhor || d > melhor.d)) melhor = {c, p, d}; } return melhor; }
  function desenhaMesa(){
    const its = naMesa(), tot = its.reduce((a, [i, q]) => a + num(i.price) * q, 0), t = troca();
    $('mesa-lista').innerHTML = its.length ? its.map(([i, q]) => `<div class="li">${fig(i)}<div><b>${esc(i.name)}</b><small>${i.esgotado ? 'Esgotado hoje' : preco(i)}</small></div><div class="qt"><button type="button" data-q="${esc(i.id)},-1" aria-label="Tirar um ${esc(i.name)}">−</button><span>${q}</span><button type="button" data-q="${esc(i.id)},1" aria-label="Mais um ${esc(i.name)}">+</button></div></div>`).join('')
      + (t ? `<div class="troca"><p><b>Sai mais em conta:</b> ${esc(t.p.map(x => x.name).join(' e '))} juntos são ${esc(t.c.name)}, por ${preco(t.c)}. Você economiza ${reais(t.d)}.</p><button type="button" class="bt" data-troca="${esc(t.c.id)}">Trocar pelo combinado</button></div>` : '')
      + `<div class="tot"><span>Total estimado</span><b>${reais(tot)}</b></div><div class="divide"><span>${pessoas > 1 ? `Dividindo em ${pessoas}: <b>${reais(tot / pessoas)}</b> cada` : 'Dividir a conta'}</span><div class="qt"><button type="button" data-p="-1" aria-label="Menos pessoas">−</button><span>${pessoas}</span><button type="button" data-p="1" aria-label="Mais pessoas">+</button></div></div><div class="acoes"><button type="button" class="bt" data-mostra>Mostrar para a equipe</button><button type="button" class="lk" data-esvazia>Esvaziar a mesa</button></div><p class="nt">Esta lista fica só no seu celular. O pedido é feito com a equipe, que confirma os valores.</p>`
      : `<p>Nada aqui ainda. Toque no + de um item para montar a sua mesa, ver o total e dividir a conta.</p><div class="acoes" style="margin-top:20px"><button type="button" class="bt" data-explore="cafes">Escolher um café</button></div>`;
  }
  $('mesa').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.q){ const [id, q] = b.dataset.q.split(','); poe(id, +q); $('av').classList.remove('on'); desenhaMesa(); } else if (b.dataset.p){ pessoas = Math.max(1, Math.min(20, pessoas + +b.dataset.p)); desenhaMesa(); } else if (b.dataset.troca){ COMBOS[b.dataset.troca].forEach(id => poe(id, -1)); poe(b.dataset.troca); avisa('Trocado pelo combinado'); desenhaMesa(); } else if (b.hasAttribute('data-esvazia')){ Object.keys(mesa).forEach(k => delete mesa[k]); pessoas = 1; guarda(); conta(); desenhaMesa(); }
    else if (b.hasAttribute('data-mostra')){ $('mostra-in').innerHTML = `<h2>Nosso pedido</h2><ul>${naMesa().map(([i, q]) => `<li><b>${q}x</b><span>${esc(i.name)}</span></li>`).join('')}</ul><p>Total estimado ${reais(naMesa().reduce((a, [i, q]) => a + num(i.price) * q, 0))}</p>`; $('mostra').showModal(); } });

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-mais],[data-abre-mesa],[data-explore],[data-busca],[data-limpa],[data-abrir-envio],#open-share'); if (!b) return; const d = b.dataset;
    if (d.mais) poe(d.mais); else if ('abreMesa' in d){ desenhaMesa(); $('mesa').showModal(); } else if (d.explore){ $('mesa').open && $('mesa').close(); vaiCat(d.explore); } else if ('busca' in d){ $('ferr').scrollIntoView({block: 'start'}); $('busca').focus({preventScroll: true}); } else if ('limpa' in d){ limpaBusca(); procura(); } else { e.preventDefault(); $('share-status').textContent = ''; $('share-dialog').showModal(); }
  });
  $$('dialog').forEach(d => { $$('[data-close]', d).forEach(b => b.addEventListener('click', () => d.close())); d.addEventListener('click', e => { if (e.target !== d) return; const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); }); });

  /* ---------- vitrine: fotos reais em curva ---------- */
  const V = [['v10','Taças da casa','Maracujá, manga, Lotus, morango e chocolate','doces',''],['v05','Tartufo','Sorvete envolto em chocolate','doces','142'],['v08','Croissant Nutella com Morango','Nutella e morangos frescos','salgados','51'],['v07','Trindad’s Campfire Gelado','Chocolate, marshmallow tostado e espresso','bebidas','24'],['v02','Brownie com Sorvete','Com calda de chocolate','doces','138'],['v15','Croissant Chocolate Belga','Aqui com Orange Coffee','salgados','50'],['v16','Espresso Tônica','Espresso, tônica e gelo','bebidas','19'],['v03','Pão de queijo e suco de laranja','Vendidos à parte','salgados','96'],['v11','Croissant Frango Cremoso','Frango desfiado e creme de queijos','salgados','45'],['v13','Orange Coffee','Espresso, laranja e toque cítrico','bebidas','18'],['v06','Misto + Cappuccino','Na chapa, com cappuccino','salgados','113'],['v12','Brownie com sorvete e soda','Uma pausa doce e refrescante','doces','138'],['v09','Torta mousse','Mousse de chocolate com cacau','doces',''],['v14','Mocha gelado','Chocolate, espresso e chantilly','bebidas',''],['v17','Coxinhas e pão de queijo','Para dividir, com molhos da casa','salgados',''],['v18','Taça de morango','Creme, morangos e calda da casa','doces',''],['v01','Taça de morango e pavê','A dupla da vitrine de doces','doces',''],['v04','Doces do balcão','Taças, brownies e cookies do dia','doces',''],['v19','Bolo de cenoura com chocolate','Fatia caseira com calda','doces','130']];
  const tr = $('vit-track'); let vf = 'all', vq = 0;
  function vdes(){ const L = V.filter(v => vf === 'all' || v[3] === vf); tr.innerHTML = L.map(v => { const it = v[4] && acha(v[4]); return `<figure class="vit-card" data-foto="${v[0]}" data-tit="${esc(v[1])}"><img src="img/vitrine/${v[0]}.webp" alt="${esc(v[1])}, foto da Trindad’s Coffee" loading="lazy" width="800" height="1000"><figcaption><h3>${esc(v[1])}</h3><p>${it && it.price ? 'R$ ' + esc(it.price) + ' · ' : ''}${esc(v[2])}</p>${it ? `<button class="vit-go" type="button" data-item="${it.id}">Ver no cardápio</button>` : ''}</figcaption></figure>`; }).join(''); tr.scrollLeft = 0; curva(); }
  function curva(){ vq = 0; const c = tr.scrollLeft + tr.clientWidth / 2, k = [...tr.children]; if (!k.length) return; const w = k[0].offsetWidth; let m = 0, md = 1e9; k.forEach((e, i) => { const d = (e.offsetLeft - tr.offsetLeft + w / 2 - c) / w, a = Math.abs(d); if (a < md){ md = a; m = i; } if (a > 4) return; if (!calmo) e.style.transform = `translateX(${-Math.sign(d) * Math.min(a, 3) * w * .10}px) rotateY(${Math.max(-46, Math.min(46, -d * 32))}deg) scale(${1 - Math.min(a, 2) * .10})`; e.style.zIndex = 20 - Math.round(a * 4); }); $('vit-count').textContent = `${m + 1} de ${k.length}`; tr.dataset.i = m; }
  tr.addEventListener('scroll', () => { if (!vq) vq = requestAnimationFrame(curva); }, {passive: true}); const vai = d => { const k = [...tr.children], i = Math.max(0, Math.min(k.length - 1, +tr.dataset.i + d)); tr.scrollTo({left: k[i].offsetLeft - tr.offsetLeft - (tr.clientWidth - k[i].offsetWidth) / 2, behavior: calmo ? 'auto' : 'smooth'}); };
  $$('[data-vs]').forEach(b => b.onclick = () => vai(+b.dataset.vs)); tr.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft'){ e.preventDefault(); vai(e.key === 'ArrowRight' ? 1 : -1); } });
  $$('[data-vf]').forEach(b => b.onclick = () => { vf = b.dataset.vf; $$('[data-vf]').forEach(x => x.setAttribute('aria-pressed', x === b)); vdes(); });
  const amplia = (src, t) => { $('large-photo').className = 'photo'; $('large-photo-img').src = src; $('large-photo-img').alt = t; $('photo-title').textContent = t; $('photo-dialog').showModal(); }, semIl = t => String(t).replace(/\s*\(imagem ilustrativa\)/i, '');
  tr.addEventListener('click', e => { if (e.target.closest('.vit-go')) return; const c = e.target.closest('.vit-card'); if (!c) return; const i = [...tr.children].indexOf(c); if (i !== +tr.dataset.i) return vai(i - tr.dataset.i); const b = c.querySelector('.vit-go'); b ? b.click() : amplia(`img/vitrine/${c.dataset.foto}.webp`, c.dataset.tit); });
  $('galeria').addEventListener('click', e => { const f = e.target.closest('figure'), im = f && f.querySelector('img'); if (im) amplia(im.src, semIl(im.alt)); });

  /* ---------- qual é o seu café: o mais próximo dos três botões ---------- */
  const G = ['int', 'doc', 'lei'].map(k => $('g-' + k)), PRE = {intenso: [9, 1, 0], suave: [3, 2, 9], cremoso: [5, 3, 7], doce: [5, 8, 6]};
  function responde(){ const q = G.map(x => { x.style.setProperty('--p', x.value * 10 + '%'); return +x.value; }), gel = $('g-gel').checked; const r = items.filter(i => i.category === 'cafes' && RECEITAS[i.id] && RECEITAS[i.id].g && !i.esgotado && (!gel || RECEITAS[i.id].frio)).map(i => { const g = RECEITAS[i.id].g; return [i, Math.hypot(g[0] - q[0], g[1] - q[1], (g[2] - q[2]) * 1.1)]; }).sort((a, b) => a[1] - b[1]); if (!r.length) return; const [i, s] = [r[0][0], r[1] && r[1][0]], el = $('resposta'); if (el.dataset.id === i.id + (s ? s.id : '')) return; el.dataset.id = i.id + (s ? s.id : ''); el.style.setProperty('--f', fundoDe(i));
    el.innerHTML = `${fotoDe(i) ? `<img src="${esc(fotoDe(i))}" alt="">` : desenho(i)}<div class="t"><h3>${esc(i.name)}</h3><p>${esc(i.detail)}</p><button type="button" class="bt" data-item="${esc(i.id)}">Ver por ${preco(i)}</button>${s ? `<button type="button" class="lk" data-item="${esc(s.id)}">Ou ${esc(s.name)}</button>` : ''}</div>`; }
  G.forEach(x => x.addEventListener('input', () => { $$('[data-guide]').forEach(b => b.setAttribute('aria-pressed', 'false')); responde(); })); $('g-gel').onchange = responde;
  $$('[data-guide]').forEach(b => b.onclick = () => { $$('[data-guide]').forEach(x => x.setAttribute('aria-pressed', x === b)); PRE[b.dataset.guide].forEach((v, i) => G[i].value = v); responde(); });

  /* enquanto a dona não troca a foto de abertura, ela acompanha a foto do cardápio (e a mesma foto não aparece duas vezes) */
  { const ab = document.querySelector('img[data-slot=abertura]'), ca = document.querySelector('img[data-slot=cardapio]'), cx = document.querySelector('.menu-foto'); const segue = () => { const propria = !!ab.dataset.slotV; cx.hidden = !propria; if (!propria && ab.getAttribute('src') !== ca.getAttribute('src')) ab.src = ca.getAttribute('src'); }; new MutationObserver(segue).observe(ca, {attributes: true, attributeFilter: ['src', 'data-slot-v']}); new MutationObserver(segue).observe(ab, {attributes: true, attributeFilter: ['data-slot-v']}); segue(); }

  /* ---------- história e barra do celular ---------- */
  $$('.historia-mais').forEach(b => b.addEventListener('click', () => { b.closest('.historia').classList.add('aberta'); b.setAttribute('aria-expanded', 'true'); }));
  document.addEventListener('click', e => { const b = e.target.closest('.historia-mais'); if (b) b.closest('.historia').classList.add('aberta'); });
  const bar = document.querySelector('.mobile-bar'); const rolou = () => { bar.classList.toggle('on', scrollY > 260); const f = $('ferr').getBoundingClientRect(); document.body.classList.toggle('no-card', f.top < 70 && f.bottom > 20); }; addEventListener('scroll', rolou, {passive: true}); rolou();

  /* ---------- compartilhe seu momento (o envio e o cupom são do cardapio-live.js) ---------- */
  { const inp = $('moment-photo'), pi = $('moment-preview'), pv = $('moment-video'), st = $('share-status'), bt = document.querySelector('.st-enviar'), leg = $('moment-caption'); let url = null; const rot = t => { if (!bt.disabled) bt.textContent = t; }, URLM = 'https://trindads.com.br/#junto-a-janela', PAD = 'Uma pausa, um café e uma boa história. No Trindad’s Coffee. #MomentosAMesa';
    const zera = () => { if (url) URL.revokeObjectURL(url); url = null; pi.hidden = pv.hidden = true; pi.removeAttribute('src'); pv.pause(); pv.removeAttribute('src'); pv.onloadedmetadata = null; rot('Enviar minha foto'); };
    inp.addEventListener('change', () => { zera(); st.textContent = ''; const f = inp.files[0]; if (!f) return; const video = /^video\//.test(f.type || '') || /\.(mp4|mov|m4v|webm|3gp)$/i.test(f.name || ''); const nao = t => { inp.value = ''; zera(); st.textContent = t; };
      if (video){ if (f.size > 60 * 1048576) return nao('Esse vídeo é grande demais. Envie um vídeo de até 30 segundos.'); url = URL.createObjectURL(f); pv.src = url; pv.hidden = false; pv.onloadedmetadata = () => { if (pv.duration > 31) nao('Seu vídeo passa de 30 segundos. Corte e escolha de novo.'); }; const p = pv.play(); if (p) p.catch(() => {}); rot('Enviar meu vídeo'); return; }
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type) || f.size > 15 * 1048576) return nao('Escolha uma foto (JPG, PNG ou WebP) ou um vídeo curto.'); url = URL.createObjectURL(f); pi.src = url; pi.hidden = false; });
    $('share-form').addEventListener('submit', e => { e.preventDefault(); if (!inp.files[0]){ st.textContent = 'Toque no quadro acima e escolha sua foto ou vídeo.'; return; } if (!window.trindadsEnvioPronto) st.textContent = 'O envio está indisponível agora. Confira a internet e tente de novo em instantes.'; });
    const copia = async () => { try { await navigator.clipboard.writeText((leg.value.trim() || PAD) + '\n' + URLM); st.textContent = 'Legenda e link copiados. Cole na sua rede favorita junto com a foto.'; } catch (e){ st.textContent = 'Não foi possível copiar automaticamente. Selecione e copie sua legenda acima.'; leg.select(); } }; $('copy-moment').onclick = copia;
    $('share-social').onclick = async () => { st.textContent = ''; const f = inp.files[0], d = {title: 'Momentos à mesa · Trindad’s Coffee', text: leg.value.trim() || PAD, url: URLM}; if (f){ if (navigator.canShare && navigator.canShare({files: [f]})) d.files = [f]; else { await copia(); return; } } if (!navigator.share) return copia(); try { await navigator.share(d); } catch (e){ if (e.name !== 'AbortError') st.textContent = 'Não foi possível compartilhar agora. Use “Copiar legenda e link”.'; } };
    const cx = document.querySelector('.cupom'); const mostrar = c => { if (!c || !c.codigo) return; cx.hidden = false; cx.querySelector('.cupom-codigo').textContent = c.codigo; cx.querySelector('.cupom-data').textContent = 'Liberado em ' + c.data; const s = document.querySelector('.cupom-chamada span'); if (s) s.innerHTML = `Seu cupom <b>${esc(c.codigo)}</b> está guardado (liberado em ${esc(c.data)}). Mostre no caixa na sua próxima visita.`; cx.scrollIntoView({behavior: 'smooth', block: 'nearest'}); }; window.trindadsCupom = {mostrar, box: cx}; try { const c = JSON.parse(localStorage.getItem('trindads-cupom-v3') || 'null'); if (c && c.codigo) mostrar(c); } catch (e) {} }

  /* ---------- extras: o código dos efeitos só é baixado quando o cliente toca ---------- */
  document.addEventListener('click', async e => { const b = e.target.closest('[data-extra]'); if (!b || b.disabled) return; const q = b.dataset.extra; b.disabled = true;
    try { const m = await import(q === 'leite' ? './extra-leite.js' : './extra-servir.js'); const d = $('tela-' + q); d.showModal(); if (m.abre() === false){ d.close(); avisa('Este efeito não abre neste aparelho.'); } } catch (x){ console.warn(x); $('tela-' + q).open && $('tela-' + q).close(); avisa('Não consegui abrir agora. Confira a internet.'); } b.disabled = false; });

  /* ---------- fogos: riscos finos de ouro, da mesma tinta da logo ---------- */
  function fogos(cv, {claro = true, y = .42, ritmo = 1500, so = 0} = {}){ const g = cv.getContext('2d'), B = []; let w = 0, h = 0, raf = 0, ult = 0, prox = 0, vis = false, n = 0; const cores = claro ? ['#b8842a', '#d3a24a', '#8f6418', '#1f6b4d'] : ['#f6d58e', '#e8b75a', '#fff1cf', '#8fd0ae'];
    const mede = () => { const d = Math.min(devicePixelRatio || 1, 2); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * d; cv.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); };
    const estoura = (x, yy, f = 1) => { const q = 30 + Math.random() * 22 | 0, c = cores[Math.random() * (Math.random() < .2 ? 4 : 3) | 0], v = (92 + Math.random() * 70) * f; for (let i = 0; i < q; i++){ const a = i / q * 6.283 + Math.random() * .1, k = v * (.72 + Math.random() * .34) * (i % 3 ? 1 : .58); B.push({x, y: yy, vx: Math.cos(a) * k, vy: Math.sin(a) * k, t: 0, d: 1.5 + Math.random() * .8, c, r: [[x, yy]]}); } };
    const q = t => { raf = 0; if (!vis || document.hidden || !cv.isConnected) return; const dt = Math.min(.04, (t - ult) / 1000); ult = t; if (t > prox && (!so || n < so)){ n++; prox = t + ritmo * (.6 + Math.random() * .9); estoura(w * (.12 + Math.random() * .76), h * (y * .35 + Math.random() * y), Math.min(1.15, w / 520 + .35)); }
      g.clearRect(0, 0, w, h); g.lineCap = 'round'; for (let i = B.length; i--;){ const p = B[i]; p.t += dt; if (p.t > p.d){ B.splice(i, 1); continue; } const at = Math.exp(-dt * 1.9); p.vx *= at; p.vy = p.vy * at + 34 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r.push([p.x, p.y]); if (p.r.length > 11) p.r.shift(); const v = 1 - p.t / p.d; g.strokeStyle = p.c; g.globalAlpha = v * (claro ? .62 : .9); g.lineWidth = .7 + v * 1.1; g.beginPath(); p.r.forEach((k, z) => z ? g.lineTo(k[0], k[1]) : g.moveTo(k[0], k[1])); g.stroke(); if (v < .5 && Math.random() < .25){ g.globalAlpha = v * 1.6; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, 1.5, 0, 7); g.fill(); } }
      g.globalAlpha = 1; if (!so || n < so || B.length) raf = requestAnimationFrame(q); };
    const vai = () => { if (!raf && vis){ ult = performance.now(); raf = requestAnimationFrame(q); } }; new ResizeObserver(mede).observe(cv); mede(); new IntersectionObserver(e => { vis = e[0].isIntersecting; vai(); }).observe(cv); document.addEventListener('visibilitychange', vai); return {estoura: (x, yy, f) => { estoura(x * w, yy * h, f); vai(); }, vai}; }

  /* ---------- ano novo: contagem na faixa ---------- */
  const festa = document.documentElement.classList.contains('ano-novo');
  { const h = new Date(Date.now() - 108e5), ano = h.getUTCFullYear() + (h.getUTCMonth() === 11 ? 1 : 0), meia = Date.UTC(ano, 0, 1, 3); $$('[data-ano]').forEach(e => e.textContent = ano); $$('[data-ano-frase]').forEach(e => e.textContent = `Um ${ano} com mais pausas.`);
    if (festa){ if (!calmo) fogos(document.querySelector('.hero .fogos'), {claro: true, y: .5, ritmo: 2600});
      const dois = n => String(n).padStart(2, '0'), falta = document.querySelector('[data-falta]'); const conta = () => { const f = Math.max(0, meia - Date.now()), d = Math.floor(f / 864e5), hh = Math.floor(f / 36e5) % 24, mm = Math.floor(f / 6e4) % 60, ss = Math.floor(f / 1e3) % 60, t = !f ? `Feliz ${ano}!` : d ? `${ano} em ${d} ${d === 1 ? 'dia' : 'dias'} e ${hh} h` : `${ano} em ${dois(hh)}:${dois(mm)}:${dois(ss)}`; if (falta.textContent !== t) falta.textContent = t; }; conta(); setInterval(conta, 1000); } }

  /* ---------- abertura: tinta de café, brilho dourado e, na virada, fogos da mesma tinta ---------- */
  { const ab = $('abre'); if (ab){ const cv = ab.querySelector('.abre-logo'), c = cv.getContext('2d', {willReadFrequently: true}), W = cv.width, H = cv.height, raiz = document.documentElement; let fim = 0, tq = 0; const sai = () => { if (fim) return; fim = 1; clearTimeout(tq); raiz.classList.remove('abrindo'); ab.classList.add('sai'); setTimeout(() => ab.remove(), 900); }; ab.addEventListener('click', sai); document.addEventListener('keydown', e => { if (e.key === 'Escape' || e.key === 'Enter') sai(); }, {once: true}); tq = setTimeout(sai, 7000);
    const im = new Image(); im.onerror = sai; im.onload = () => { c.drawImage(im, 0, 0, W, H); const d = c.getImageData(0, 0, W, H).data, px = [], o = c.createImageData(W, H), q = o.data; c.clearRect(0, 0, W, H); for (let i = 0; i < W * H; i++) if (d[i * 4] > 6) px.push(i); let t0 = 0; const D = calmo ? 0 : 2.3, fg = festa && !calmo ? fogos(ab.querySelector('.abre-fogos'), {claro: true, y: .6, ritmo: 1e9, so: 1e-9}) : null; let foi = 0;
      const pinta = (lim, br) => { for (const i of px){ const t = d[i * 4 + 1], v = t <= lim ? 1 : t <= lim + 4 ? (lim + 4 - t) / 4 : 0, k = i * 4; if (!v){ q[k + 3] = 0; continue; } const x = i % W, y = i / W | 0; let r = 58, g = 38, b = 25; if (y > 650){ r = 122; g = 88; b = 44; } const dx = Math.abs(x + y * .35 - br); if (dx < 150){ const z = (1 - dx / 150) ** 2; r += (222 - r) * z; g += (172 - g) * z; b += (84 - b) * z; } q[k] = r; q[k + 1] = g; q[k + 2] = b; q[k + 3] = d[k] * v; } c.putImageData(o, 0, 0); };
      const passo = t => { if (fim) return; if (!t0) t0 = t; const s = (t - t0) / 1000, p = D ? Math.min(1, s / D) : 1, e = p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2, br = s > D ? (s - D) / .95 * (W + H * .35 + 300) - 150 : -1e3; pinta(e * 256, br); if (s > D && !foi){ foi = 1; ab.classList.add('pronta'); if (fg) [[.5, .24, 1.25], [.17, .36, .85], [.83, .32, .95], [.3, .15, .7], [.72, .14, .75]].forEach(([x, y, f], i) => setTimeout(() => fim || fg.estoura(x, y, f), i * 230)); setTimeout(sai, calmo ? 900 : festa ? 2300 : 1150); } if (s < D + 1) requestAnimationFrame(passo); }; requestAnimationFrame(passo); }; im.src = 'img/traco.webp'; } }

  if ('serviceWorker' in navigator && /(^|\.)trindads\.com\.br$/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
  queueMicrotask(() => { vdes(); PRE.cremoso.forEach((v, i) => G[i].value = [6, 5, 4][i]); responde(); conta(); });
  return {lista, acha, preco, poe, esc, avisa, calmo, entende, mesa, troca};
})();
setMenu(tabs[0]);
