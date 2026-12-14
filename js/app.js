/* Cardápio, sacola, busca, atendimento e navegação. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const real = (c) => brl.format(c / 100);
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const limpo = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const icone = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ZAP = String((window.BRASA_CONFIG || {}).WHATSAPP_NUMBER || '').replace(/\D/g, '');
  const linkZap = (txt) => `https://wa.me/${ZAP}?text=${encodeURIComponent(txt)}`;

  /* ---------- catálogo (valores ilustrativos, em centavos) ---------- */
  const EXTRA = {
    queijo: ['Queijo extra', 400], bacon: ['Bacon crocante', 600], smash: ['Smash extra', 900],
    molho: ['Molho da casa', 300], molhoVeg: ['Molho vegetal extra', 300], picles: ['Picles extra', 200],
    jalapeno: ['Jalapeño extra', 300], gelo: ['Copo com gelo e limão', 0]
  };
  const PRODUTOS = [
    { id: 'da-casa', cat: 'burgers', nome: 'Da Casa', desc: 'Smash duplo, brioche, picles e molho cremoso de queijo', preco: 3690, img: [671, 683], alt: 'Burger Da Casa com smash duplo e molho de queijo escorrendo', classe: 'casa-d', extras: ['queijo', 'bacon', 'smash', 'picles'] },
    { id: 'classico', cat: 'burgers', nome: 'Clássico', desc: 'Smash, queijo, picles e molho da casa', preco: 2690, img: [435, 324], alt: 'Burger Clássico com queijo derretido', classe: 'meio', extras: ['queijo', 'bacon', 'smash', 'molho'] },
    { id: 'bacon', cat: 'burgers', nome: 'Bacon', desc: 'Smash, queijo e bacon crocante', preco: 3290, img: [492, 332], alt: 'Burger com tiras de bacon e queijo', classe: 'meio', extras: ['queijo', 'bacon', 'smash', 'molho'] },
    { id: 'frango', cat: 'burgers', nome: 'Frango', desc: 'Frango crocante, alface e molho', preco: 2990, img: [418, 333], alt: 'Burger de frango crocante com alface', extras: ['queijo', 'bacon', 'molho'] },
    { id: 'picante', cat: 'burgers', nome: 'Picante', desc: 'Smash, queijo e jalapeño', preco: 3290, img: [462, 350], alt: 'Burger com jalapeño e molho picante', extras: ['queijo', 'jalapeno', 'smash', 'molho'] },
    { id: 'vegetal', cat: 'burgers', nome: 'Vegetal', desc: 'Burger vegetal, folhas e molho vegetal', preco: 2990, img: [433, 342], alt: 'Burger vegetal com folhas, tomate e cebola', extras: ['molhoVeg', 'picles'] },
    { id: 'fritas', cat: 'porcoes', nome: 'Fritas da Casa', desc: 'Batatas crocantes', preco: 1690, extras: ['queijo', 'bacon', 'molho'] },
    { id: 'fritas-qb', cat: 'porcoes', nome: 'Fritas com Queijo e Bacon', desc: 'Batatas, queijo e bacon', preco: 2490, extras: ['queijo', 'bacon', 'molho'] },
    { id: 'refri', cat: 'bebidas', nome: 'Refrigerante', desc: 'Lata 350 ml', preco: 790, extras: ['gelo'] },
    { id: 'cha', cat: 'bebidas', nome: 'Chá Gelado', desc: 'Bebida gelada 350 ml', preco: 990, extras: ['gelo'] }
  ];
  const CAT = { burgers: 'Hambúrgueres', porcoes: 'Porções', bebidas: 'Bebidas' };
  const prod = (id) => PRODUTOS.find((p) => p.id === id);
  const foto = (p, lazy) => `<img src="assets/img/${p.id}.webp" width="${p.img[0]}" height="${p.img[1]}" alt="${esc(p.alt)}"${lazy ? ' loading="lazy"' : ''}>`;
  const mini = (p) => p.img ? `<span class="mini"><img src="assets/img/${p.id}.webp" width="${p.img[0]}" height="${p.img[1]}" alt=""></span>` : `<span class="mini let" aria-hidden="true">${p.nome[0]}</span>`;

  /* ---------- cardápio ---------- */
  let cat = 'tudo', termo = '';
  const acha = (t) => { const q = limpo(t).split(/\s+/).filter(Boolean); return (p) => { const alvo = limpo(`${p.nome} ${p.desc} ${CAT[p.cat]}`); return q.every((w) => alvo.includes(w)); }; };
  const botaoAdd = (p) => `<button class="add" type="button" data-add="${p.id}" aria-label="Adicionar ${esc(p.nome)} à sacola"><span>Adicionar</span><span class="m" aria-hidden="true"></span></button>`;

  function montarCardapio() {
    const lista = PRODUTOS.filter((p) => cat === 'tudo' || p.cat === cat).filter(acha(termo));
    const b = lista.filter((p) => p.cat === 'burgers');
    const box = $('#burgers');
    box.hidden = !b.length;
    box.classList.toggle('filtrado', b.length < 6);
    box.innerHTML = b.map((p) => `<article class="prod ${p.classe || ''}">
      <button class="foto" type="button" data-ver="${p.id}" aria-label="Personalizar ${esc(p.nome)}">${foto(p, true)}</button>
      <div><h3><button type="button" data-ver="${p.id}">${p.nome}</button></h3><p class="d">${p.desc}</p></div>
      <div class="pe"><span class="preco">${real(p.preco)}</span>${botaoAdd(p)}</div></article>`).join('');
    const grupos = ['porcoes', 'bebidas'].map((c) => [c, lista.filter((p) => p.cat === c)]).filter(([, l]) => l.length);
    const papel = $('#papel');
    papel.hidden = !grupos.length;
    const folha = $('.folha', papel);
    folha.classList.toggle('uma', grupos.length < 2);
    folha.innerHTML = grupos.map(([c, l]) => `<div class="${c}"><h3>${CAT[c]}</h3>${l.map((p) => `<article class="item">
      <h4><button type="button" data-ver="${p.id}">${p.nome}</button></h4>
      <div class="l"><p class="d">${p.desc}</p><span class="preco">${real(p.preco)}</span>${botaoAdd(p)}</div></article>`).join('')}</div>`).join('');
    const vazio = $('#vazio');
    vazio.hidden = lista.length > 0;
    if (!lista.length) $('.vz-t span', vazio).textContent = termo.trim();
    $$('[data-filtro]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.filtro === cat));
    return lista.length;
  }
  function filtrar(c, t) {
    if (c !== undefined) cat = c;
    if (t !== undefined) { termo = t; $('#filtro-texto').value = t; }
    const n = montarCardapio();
    $('#cardapio-status').textContent = n === 1 ? '1 item no cardápio' : `${n} itens no cardápio`;
  }

  /* ---------- sacola ---------- */
  const CHAVE = 'brasaepao.sacola.v1';
  let sacola = [], vista = 'itens';
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE) || '[]');
    if (Array.isArray(salvo)) sacola = salvo.filter((i) => i && prod(i.id)).map((i) => ({
      id: i.id, q: Math.min(20, Math.max(1, Math.trunc(i.q) || 1)), obs: String(i.obs || '').slice(0, 140),
      extras: (Array.isArray(i.extras) ? i.extras : []).filter((e) => prod(i.id).extras.includes(e))
    }));
  } catch (e) { /* armazenamento indisponível: segue só na memória */ }
  const unit = (i) => prod(i.id).preco + i.extras.reduce((s, e) => s + EXTRA[e][1], 0);
  const total = () => sacola.reduce((s, i) => s + unit(i) * i.q, 0);
  const qtdTotal = () => sacola.reduce((s, i) => s + i.q, 0);

  function gravar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(sacola)); } catch (e) { /* idem */ }
    const n = qtdTotal(), c = $('.conta');
    c.hidden = !n; c.textContent = n;
    $('.sacola').setAttribute('aria-label', n ? `Abrir sacola, ${n} ${n === 1 ? 'item' : 'itens'}` : 'Abrir sacola, vazia');
  }
  function adicionar(id, q = 1, extras = [], obs = '') {
    extras = [...extras].sort(); obs = obs.trim().slice(0, 140);
    const igual = sacola.find((i) => i.id === id && i.obs === obs && i.extras.join() === extras.join());
    if (igual) igual.q = Math.min(20, igual.q + q); else sacola.push({ id, q, extras, obs });
    gravar();
    avisar(`${prod(id).nome} na sacola`);
  }
  function voar(origem, p) {
    const alvo = $('.sacola'), fim = alvo.getBoundingClientRect();
    const pulsar = () => { alvo.classList.remove('bate'); void alvo.offsetWidth; alvo.classList.add('bate'); };
    if (!origem || calmo()) return pulsar();
    const o = origem.getBoundingClientRect();
    const el = p.img ? new Image() : document.createElement('span');
    const w = p.img ? Math.min(150, o.width) : 34, h = p.img ? w * p.img[1] / p.img[0] : 34;
    if (p.img) el.src = `assets/img/${p.id}.webp`; else el.style.cssText = 'background:var(--mus);border-radius:50%';
    el.className = 'voa'; el.style.width = w + 'px'; el.style.height = h + 'px';
    if (p.img) el.alt = '';
    document.body.append(el);
    const x0 = o.left + o.width / 2 - w / 2, y0 = Math.min(innerHeight - h, Math.max(0, o.top + o.height / 2 - h / 2));
    const x1 = fim.left + fim.width / 2 - w / 2, y1 = fim.top + fim.height / 2 - h / 2;
    el.animate([
      { transform: `translate(${x0}px,${y0}px)`, opacity: 1 },
      { transform: `translate(${x0 + (x1 - x0) * 0.45}px,${Math.min(y0, y1 + 140) - 30}px) scale(.7)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${x1}px,${y1}px) scale(.12)`, opacity: 0.4 }
    ], { duration: 560, easing: 'cubic-bezier(.4,0,.3,1)' }).finished.catch(() => {}).then(() => { el.remove(); pulsar(); });
  }

  const dS = $('#d-sacola');
  const cabeca = (t, id, rot) => `<div class="d-cab"><h2 id="${id}" tabindex="-1">${t}</h2><button class="ico" type="button" data-fechar aria-label="${rot}">${icone('x')}</button></div>`;
  function textoPedido() {
    return ['Pedido Brasa & Pão', '', ...sacola.map((i) => {
      const l = [`${i.q}x ${prod(i.id).nome} (${real(unit(i) * i.q)})`];
      if (i.extras.length) l.push('   Com: ' + i.extras.map((e) => EXTRA[e][0].toLowerCase()).join(', '));
      if (i.obs) l.push('   Obs.: ' + i.obs);
      return l.join('\n');
    }), '', `Total: ${real(total())}`].join('\n');
  }
  function montarSacola(foco) {
    if (!sacola.length) {
      vista = 'itens';
      dS.innerHTML = cabeca('Sua sacola', 's-tit', 'Fechar sacola') + `<div class="s-vazia"><p>A chapa está quente. Falta o seu pedido.</p><p class="nota">Escolha um burger no cardápio e ele aparece aqui.</p><a class="btn btn-m" href="#cardapio" data-cat="tudo">Ver cardápio ${icone('seta')}</a></div>`;
    } else if (vista === 'resumo') {
      dS.innerHTML = cabeca('Resumo do pedido', 's-tit', 'Fechar sacola') + `
        <p class="demo" role="status"><b>Nenhum pedido foi enviado</b>Esta é uma demonstração. Você pode copiar o resumo abaixo.</p>
        <div class="resumo" tabindex="0" aria-label="Texto do pedido">${esc(textoPedido())}</div>
        <div class="s-pe" style="margin-top:auto"><button class="btn btn-m" type="button" data-s="copiar">Copiar pedido</button>
        ${ZAP ? `<a class="btn btn-g" href="${esc(linkZap(textoPedido()))}" target="_blank" rel="noopener noreferrer">Abrir no WhatsApp</a>` : ''}
        <button class="tirar" type="button" data-s="voltar">Voltar para a sacola</button></div>`;
    } else {
      dS.innerHTML = cabeca('Sua sacola', 's-tit', 'Fechar sacola') + `<div class="s-itens">${sacola.map((i, n) => {
        const p = prod(i.id);
        return `<article class="linha">${mini(p)}<div><h3>${p.nome}</h3>${i.extras.length ? `<small>${i.extras.map((e) => EXTRA[e][0] + (EXTRA[e][1] ? ` (+ ${real(EXTRA[e][1])})` : '')).join(', ')}</small>` : ''}${i.obs ? `<small>“${esc(i.obs)}”</small>` : ''}</div><span class="preco">${real(unit(i) * i.q)}</span>
        <div class="pe"><div class="qtd"><button type="button" data-s="menos" data-n="${n}" aria-label="Diminuir ${esc(p.nome)}"${i.q <= 1 ? ' disabled' : ''}>−</button><output aria-label="Quantidade">${i.q}</output><button type="button" data-s="mais" data-n="${n}" aria-label="Aumentar ${esc(p.nome)}"${i.q >= 20 ? ' disabled' : ''}>+</button></div><button class="tirar" type="button" data-s="tirar" data-n="${n}" aria-label="Remover ${esc(p.nome)}">Remover</button></div></article>`;
      }).join('')}</div>
      <div class="s-pe"><div class="sub"><span>Subtotal</span><b>${real(total())}</b></div><button class="btn btn-m" type="button" data-s="resumo">Revisar pedido ${icone('seta')}</button><p class="nota">Valores ilustrativos. Sem pagamento e sem dados pessoais.</p></div>`;
    }
    if (foco) { const el = $(foco, dS); (el && !el.disabled ? el : $('#s-tit', dS)).focus({ preventScroll: true }); }
  }
  dS.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-s]'); if (!b) return;
    const a = b.dataset.s, n = +b.dataset.n, i = sacola[n];
    if (a === 'mais') i.q = Math.min(20, i.q + 1);
    if (a === 'menos') i.q = Math.max(1, i.q - 1);
    if (a === 'tirar') sacola.splice(n, 1);
    if (a === 'resumo' || a === 'voltar') { vista = a === 'resumo' ? 'resumo' : 'itens'; montarSacola('#s-tit'); dS.scrollTop = 0; return; }
    if (a === 'copiar') { b.textContent = (await copiar(textoPedido())) ? 'Pedido copiado' : 'Selecione o texto e copie'; setTimeout(() => { if (b.isConnected) b.textContent = 'Copiar pedido'; }, 2600); return; }
    gravar();
    montarSacola(a === 'tirar' ? '#s-tit' : `[data-s=${a}][data-n="${n}"]`);
  });
  async function copiar(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {
      const x = document.createElement('textarea'); x.value = t; x.style.cssText = 'position:fixed;opacity:0'; dS.append(x); x.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (_) { /* sem suporte */ }
      x.remove(); return ok;
    }
  }

  /* ---------- produto ---------- */
  const dP = $('#d-produto');
  function verProduto(id) {
    const p = prod(id);
    dP.innerHTML = `<button class="ico x" type="button" data-fechar aria-label="Fechar ${esc(p.nome)}">${icone('x')}</button><form>
      <div class="p-img${p.img ? '' : ' let'}">${p.img ? foto(p) : `<span aria-hidden="true">${p.nome}</span>`}</div>
      <div class="p-txt"><h2 id="p-nome">${p.nome}</h2><p class="nota">${p.desc}</p><p class="preco" style="margin-top:12px">${real(p.preco)}</p>
        <fieldset><legend>${p.cat === 'bebidas' ? 'Como servir' : 'Adicionais'}</legend>${p.extras.map((e) => `<label class="op"><input type="checkbox" name="extra" value="${e}"><span>${EXTRA[e][0]}</span><span>${EXTRA[e][1] ? '+ ' + real(EXTRA[e][1]) : 'Sem custo'}</span></label>`).join('')}</fieldset>
        <label class="rot" for="p-obs">Observações</label><textarea id="p-obs" name="obs" maxlength="140" placeholder="${p.cat === 'burgers' ? 'Ex.: sem cebola, carne bem passada' : 'Ex.: pouco sal, sem gelo'}"></textarea>
        <div class="p-pe"><div class="qtd"><button type="button" data-q="-1" aria-label="Diminuir quantidade" disabled>−</button><output aria-label="Quantidade">1</output><button type="button" data-q="1" aria-label="Aumentar quantidade">+</button></div><button class="btn btn-m" type="submit"></button></div>
      </div></form>`;
    const f = $('form', dP), out = $('output', f), envia = $('[type=submit]', f);
    let q = 1;
    const extras = () => $$('[name=extra]:checked', f).map((x) => x.value);
    const att = () => {
      out.textContent = q;
      $('[data-q="-1"]', f).disabled = q <= 1; $('[data-q="1"]', f).disabled = q >= 20;
      envia.textContent = `Adicionar ${real(unit({ id, extras: extras() }) * q)}`;
    };
    f.addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if (b) { q = Math.min(20, Math.max(1, q + +b.dataset.q)); att(); } });
    f.addEventListener('change', att);
    f.addEventListener('submit', (e) => { e.preventDefault(); const x = extras(), o = f.obs.value; fechar(dP); adicionar(id, q, x, o); voar(null, p); });
    att(); abrir(dP); dP.scrollTop = 0;
  }

  /* ---------- diálogos ---------- */
  const dialogos = $$('dialog');
  function abrir(d) {
    dialogos.forEach((x) => { if (x !== d && x.open) x.close(); });
    if (!d.open) d.showModal();
    BRASA.travar(true);
  }
  function fechar(d) { if (d.open) d.close(); if (!dialogos.some((x) => x.open)) BRASA.travar(false); }
  dialogos.forEach((d) => {
    d.addEventListener('close', () => { if (!dialogos.some((x) => x.open)) BRASA.travar(false); });
    d.addEventListener('pointerdown', (e) => { d._fora = e.target === d && fora(d, e); });
    d.addEventListener('click', (e) => { if (e.target === d && d._fora && fora(d, e)) fechar(d); });
  });
  const fora = (d, e) => { const r = d.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };

  /* ---------- busca ---------- */
  const campoB = $('#busca-texto'), res = $('#busca-res');
  function buscar() {
    const t = campoB.value, l = t.trim() ? PRODUTOS.filter(acha(t)) : PRODUTOS.slice(0, 3);
    res.innerHTML = (t.trim() ? '' : '<p class="nota" style="padding:8px 0 12px">Para começar</p>') + (l.length
      ? l.map((p) => `<button class="achado" type="button" data-ver="${p.id}">${mini(p)}<span><b>${p.nome}</b><small>${p.desc}</small></span><span class="preco">${real(p.preco)}</span></button>`).join('')
      : `<p style="padding:12px 0 6px;font:400 1.75rem/1.15 var(--serif);overflow-wrap:anywhere">Nada com “${esc(t.trim())}”.</p><p class="nota">Busque por um ingrediente, como queijo, bacon ou picles.</p>`);
  }
  campoB.addEventListener('input', buscar);
  campoB.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const p = $('.achado', res); if (p && campoB.value.trim()) p.click(); } });

  /* ---------- atendimento demonstrativo ---------- */
  const PERGUNTAS = [
    ['Como faço um pedido?', 'Escolha os itens no cardápio, ajuste adicionais e observações e abra a sacola. No fim, você revisa tudo e pode copiar o resumo.'],
    ['Posso tirar ou acrescentar ingredientes?', 'Pode. Toque no nome ou na foto do item para escolher adicionais. Para tirar algo, escreva nas observações.'],
    ['Tem opção sem carne?', 'Tem. O Vegetal leva burger vegetal, folhas e molho vegetal. As Fritas da Casa também não levam carne.'],
    ['Vocês fazem entrega?', 'Este site é uma demonstração de uma marca fictícia, então não há entrega nem retirada. O cardápio e a sacola funcionam para você testar.']
  ];
  const dC = $('#d-chat');
  dC.innerHTML = cabeca('Atendimento', 'c-tit', 'Fechar atendimento') + `<div id="conversa" role="log" aria-live="polite" tabindex="0" aria-label="Conversa"><p>Olá! Este é um atendimento demonstrativo, com respostas prontas. O que você quer saber?</p></div>
    <div class="perguntas">${PERGUNTAS.map((p, n) => `<button type="button" data-p="${n}">${p[0]}</button>`).join('')}<a class="dest" href="#cardapio" data-cat="tudo">Ver cardápio ${icone('seta')}</a>${ZAP ? `<a class="dest" href="${linkZap('Olá! Vim pelo site da Brasa & Pão.')}" target="_blank" rel="noopener noreferrer">Continuar no WhatsApp ${icone('seta')}</a>` : ''}</div>`;
  dC.addEventListener('click', (e) => {
    const b = e.target.closest('[data-p]'); if (!b) return;
    const [p, r] = PERGUNTAS[b.dataset.p], c = $('#conversa');
    c.insertAdjacentHTML('beforeend', `<p class="eu">${p}</p><p>${r}</p>`);
    c.scrollTo({ top: c.scrollHeight, behavior: calmo() ? 'auto' : 'smooth' });
  });

  /* ---------- aviso ---------- */
  let tAviso;
  function avisar(t) {
    const a = $('#aviso');
    a.innerHTML = `<span>${esc(t)}</span><button type="button" data-abrir="sacola">Ver sacola</button>`;
    a.classList.add('on'); clearTimeout(tAviso);
    tAviso = setTimeout(() => a.classList.remove('on'), 4200);
  }

  /* ---------- cliques da página ---------- */
  const nav = $('#nav');
  function irSecao(id, foco) {
    const alvo = document.getElementById(id); if (!alvo) return;
    const longe = Math.abs(alvo.getBoundingClientRect().top) > innerHeight * 2.5;
    BRASA.ir(id === 'inicio' ? 0 : alvo, id === 'inicio' ? 0 : -nav.offsetHeight + (id === 'cardapio' ? 24 : 0), longe ? 1.8 : 1.1);
    if (foco) { alvo.tabIndex = -1; alvo.focus({ preventScroll: true }); }
  }
  document.addEventListener('click', (e) => {
    const t = e.target.closest('a[href^="#"],[data-abrir],[data-fechar],[data-pedir],[data-ver],[data-add],[data-filtro],[data-limpar]');
    if (!t) return;
    const d = t.dataset;
    if (d.fechar !== undefined) return fechar(t.closest('dialog'));
    if (d.ver) return verProduto(d.ver);
    if (d.add) { const c = t.closest('.prod'); voar(c ? $('.foto img', c) : t, prod(d.add)); return adicionar(d.add); }
    if (d.filtro) return filtrar(d.filtro);
    if (d.limpar !== undefined) { filtrar('tudo', ''); $('#filtro-texto').focus(); return; }
    if (d.abrir) {
      $('#aviso').classList.remove('on');
      if (d.abrir === 'sacola') { vista = 'itens'; montarSacola(); }
      if (d.abrir === 'busca') { campoB.value = ''; buscar(); }
      return abrir($('#d-' + d.abrir));
    }
    // links internos e "Fazer pedido": com itens abre a sacola, sem itens leva ao cardápio
    if (d.pedir !== undefined && sacola.length) { vista = 'itens'; montarSacola(); return abrir(dS); }
    e.preventDefault();
    dialogos.forEach((x) => x.open && x.close()); BRASA.travar(false);
    if (d.cat) filtrar(d.cat, '');
    const id = d.pedir !== undefined ? 'cardapio' : t.getAttribute('href').slice(1);
    requestAnimationFrame(() => irSecao(id, t.classList.contains('pular') || e.detail === 0));
  });
  $('#filtro-texto').addEventListener('input', (e) => filtrar(undefined, e.target.value));

  /* ---------- estado da navegação ---------- */
  const chat = $('#chat-b'), sec = { inicio: $('#inicio'), cardapio: $('#cardapio'), sobre: $('#sobre'), final: $('#final') };
  const faixa = $('.faixa');
  let espera = false;
  function estado() {
    espera = false;
    const top = (el) => el.getBoundingClientRect().top, meio = innerHeight * 0.4;
    nav.classList.toggle('solida', sec.inicio.getBoundingClientRect().bottom < nav.offsetHeight + 4 || (!document.documentElement.classList.contains('live') && scrollY > 10));
    const f = sec.final.getBoundingClientRect(), cy = innerHeight - 50;
    chat.classList.toggle('inv', f.top < cy && f.bottom > cy);
    chat.classList.toggle('sai', faixa.getBoundingClientRect().top < innerHeight - 10); // o rodapé já traz o atalho
    const em = top(sec.sobre) < meio ? (f.bottom < meio ? '' : 'sobre') : top(sec.cardapio) < meio ? 'cardapio' : 'inicio';
    $$('.links a').forEach((a) => {
      const on = a.hash === '#' + em && (em !== 'cardapio' || a.dataset.cat === cat);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  const agenda = () => { if (!espera) { espera = true; requestAnimationFrame(estado); } };
  addEventListener('scroll', agenda, { passive: true }); addEventListener('resize', agenda);
  new MutationObserver(agenda).observe($('#burgers'), { childList: true });

  montarCardapio(); gravar(); estado();
  if (location.hash.length > 1) addEventListener('load', () => irSecao(location.hash.slice(1)));
})();
