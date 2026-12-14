/* Narrativa em três atos: tudo é função da posição do scroll, exceto a abertura, que toca por tempo. */
(() => {
  const raiz = document.documentElement;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (v, a, b) => clamp((v - a) / (b - a));
  const smooth = (t) => t * t * (3 - 2 * t);
  const outCubic = (t) => 1 - (1 - t) ** 3;
  const inOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

  const FPS = 25, BG = '#110E09';
  const FIM_A = 105, FIM_B = 105, FIM_C = 82;
  const inicio = $('#inicio'), palco = $('#palco'), cv = $('#filme'), vitrine = $('#vitrine');
  const ctx = cv.getContext('2d');
  const camada = document.createElement('canvas');
  const cx2 = camada.getContext('2d');
  const fita = Object.assign(document.createElement('canvas'), { width: 6, height: 1 }).getContext('2d', { alpha: false });
  fita.imageSmoothingQuality = 'high';

  let vivo = raiz.classList.contains('live');
  let W = 0, H = 0, C = 0, u = 1, dpr = 1, retrato = false, alcance = 1;
  let vit = { x: 0, y: 0, w: 1, h: 1 };
  let quadro = 0, sujo = true, introIni = 0, introFim = false, visivel = true;
  let lenis = null, worker = null, ultimaChave = '', ultimoBitmap = null, alvos = [];

  /* ---------- laço único: Lenis e canvas ---------- */
  const acordar = () => { if (!quadro) quadro = requestAnimationFrame(passo); };
  const marcar = () => { sujo = true; acordar(); };
  function passo(agora) {
    quadro = 0;
    if (lenis) lenis.raf(agora);
    if (vivo && visivel) desenhar(agora);
    const intro = vivo && visivel && introIni && !introFim;
    if (intro || (sujo && vivo && visivel) || (lenis && lenis.isScrolling === 'smooth')) acordar();
    else if (lenis) lenis.time = 0; // evita salto de tempo ao retomar
  }

  if (window.Lenis && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    lenis = new Lenis({ duration: 1.35, easing: (t) => Math.min(1, 1.001 - 2 ** (-10 * t)), smoothWheel: true });
    addEventListener('wheel', acordar, { passive: true });
  }
  window.BRASA = {
    ir(alvo, deslocar = 0, duracao = 1.5) {
      if (lenis) { lenis.start(); lenis.scrollTo(alvo, { offset: deslocar, duration: duracao, lock: false }); acordar(); return; }
      const y = typeof alvo === 'number' ? alvo : alvo.getBoundingClientRect().top + scrollY;
      scrollTo({ top: y + deslocar });
    },
    travar(sim) { raiz.classList.toggle('trava', sim); if (lenis) lenis[sim ? 'stop' : 'start'](); }
  };

  /* ---------- versão estática ---------- */
  function estatico() {
    vivo = false;
    raiz.classList.remove('live'); raiz.classList.add('estatico');
    $$('#palco [data-src]').forEach((i) => { if (!i.src) i.src = i.dataset.src; });
    $$('#palco [style]').forEach((el) => { if (!el.dataset.ver) el.removeAttribute('style'); else { el.style.opacity = el.style.visibility = el.style.transform = ''; } });
    $$('.reveal').forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
    if (worker) { worker.terminate(); worker = null; }
    cache.forEach((b) => b.close()); cache.clear(); ultimoBitmap = null;
    if (lenis) lenis.resize();
  }

  /* ---------- quadros: blobs por clipe + cache LRU de bitmaps ---------- */
  const blobs = { a: [], b: [], c: [] };
  const cache = new Map();
  const abrindo = new Set();
  const mem = navigator.deviceMemory || 4;
  const pequeno = Math.min(screen.width, screen.height) <= 820;
  const LIMITE = pequeno ? 26 : mem >= 8 ? 60 : 36;
  const FW = pequeno || mem < 4 ? 1280 : 1600, FH = FW * 9 / 16;
  const FIXOS = new Set(['a' + FIM_A, 'b' + FIM_B, 'c' + FIM_C]);

  function pegar(k, i) {
    const id = k + i, b = cache.get(id);
    if (b) { cache.delete(id); cache.set(id, b); }
    return b;
  }
  // quadro pedido ou o válido mais próximo já em memória
  function perto(k, i) {
    const b = pegar(k, i);
    if (b) return b;
    for (let d = 1; d < 14; d++) {
      const c = cache.get(k + (i - d)) || cache.get(k + (i + d));
      if (c) return c;
    }
    return null;
  }
  function pedir(lista) { alvos = lista; bombear(); }
  function bombear() {
    for (const [k, i] of alvos) {
      if (abrindo.size >= 4) return;
      const id = k + i, blob = blobs[k][i];
      if (!blob || cache.has(id) || abrindo.has(id)) continue;
      abrindo.add(id);
      createImageBitmap(blob).then((b) => {
        abrindo.delete(id);
        if (!vivo) return b.close();
        cache.set(id, b);
        if (cache.size > LIMITE) {
          const usados = new Set(alvos.map(([a, n]) => a + n));
          for (const [c, bm] of cache) {
            if (cache.size <= LIMITE) break;
            if (FIXOS.has(c) || usados.has(c) || bm === ultimoBitmap) continue;
            cache.delete(c); bm.close();
          }
        }
        marcar(); bombear();
      }, () => abrindo.delete(id));
    }
  }

  /* ---------- medidas ---------- */
  const MQ = matchMedia('(max-width:820px) and (max-aspect-ratio:11/10)');
  const labs = $$('.lab'), tags = $$('#tags button'), tracos = $$('#tracos i');
  const u1 = $('#u1'), u1a = $('#u1 .a'), u1b = $('#u1 .b'), rolar = $('.rolar');
  const u2t = $('#u2 .t'), u2e = $('#u2 .eb'), u3t = $('#u3 .t'), setas = $$('.seta');
  const LAB_D = [[874, 239], [866, 335], [898, 531], [866, 623]];
  const LAB_R = [[0.612, 0.232], [0.595, 0.357], [0.617, 0.598], [0.598, 0.71]];

  function medir() {
    if (!vivo) return;
    W = palco.clientWidth; H = palco.clientHeight;
    retrato = MQ.matches;
    const dy = !retrato && innerHeight <= 760 ? 22 : 0;
    C = H / 2 + dy; // centro vertical do quadro de 1440 × 810
    u = retrato ? 1 : Math.min(innerWidth / 1440, (H - 2 * dy) / 810);
    alcance = Math.max(1, inicio.offsetHeight - H);
    dpr = Math.min(devicePixelRatio || 1, mem >= 8 ? 2 : 1.5);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const prop = 1086 / 1920;
    if (retrato) {
      // vitrine maior que a tela: o fim do scroll percorre os seis pedestais
      const topo = u3t.offsetTop + u3t.offsetHeight + 24, base = H - 24;
      const w = Math.max(1.04 * W, Math.min(1.6 * W, (base - topo) / prop)), h = w * prop;
      vit = { w, h, x: 0, y: topo + Math.max(0, (base - topo - h) / 2), pan: w - W };
    } else {
      const w = 1440 * u;
      vit = { w, h: w * prop, x: W / 2 - w / 2, y: C - 405 * u, pan: 0 };
    }
    Object.assign(vitrine.style, { left: vit.x + 'px', top: vit.y + 'px', width: vit.w + 'px', height: vit.h + 'px' });
    const f = moldura(1);
    labs.forEach((l, i) => {
      let x, y, fim;
      if (retrato) { x = f.x + LAB_R[i][0] * f.w + 7; y = f.y + LAB_R[i][1] * f.h; fim = 0.655 * W; }
      else { x = W / 2 + (LAB_D[i][0] - 720) * u; y = C + (LAB_D[i][1] - 405) * u; fim = W / 2 + 240 * u; }
      l.style.left = x + 'px'; l.style.top = y + 'px';
      l.firstElementChild.style.width = Math.max(8, fim - x) + 'px';
    });
    ultimaChave = '';
    marcar();
  }

  function moldura(k2) {
    let w, x, y;
    if (retrato) {
      w = 2.2 * W; // em retratos largos, a altura também limita o filme
      w = Math.min(w, H * 1.25);
      const h = w * 9 / 16;
      x = lerp(0.5, 0.385, k2) * W - 0.485 * w;
      y = lerp(0.5, 0.53, k2) * H - h / 2;
    } else {
      w = lerp(1290, 1477, k2) * u;
      y = C + lerp(-378, -374, k2) * u;
      x = W / 2 + lerp(4, -16, k2) * u - lerp(0.492, 0.48, k2) * w;
    }
    return { x, y, w, h: w * 9 / 16 };
  }

  /* ---------- linha do tempo ---------- */
  function filmeEm(s, agora) {
    if (s <= 0) {
      const t = introFim ? FIM_A / FPS : introIni ? Math.min((agora - introIni) / 1000, FIM_A / FPS) : 0;
      if (introIni && t >= FIM_A / FPS) introFim = true;
      return ['a', t];
    }
    if (introIni) introFim = true;
    if (s < 0.3) return ['b', (2 * s) / 0.3];
    if (s < 0.4) return ['b', 2 + 2.2 * outCubic((s - 0.3) / 0.1)];
    if (s < 0.55) return ['b', FIM_B / FPS];
    return ['c', Math.min(FIM_C / FPS, (3.3 * (s - 0.55)) / 0.2)];
  }
  const ULT = { a: FIM_A, b: FIM_B, c: FIM_C };

  function pintar(g, img, alfa, f, esticar) {
    if (!img || alfa <= 0.004) return;
    g.globalAlpha = alfa;
    if (esticar && f.y > 0) {
      // faixa central nítida (bisnaga e queijo) e laterais alisadas, sem riscas de compressão
      const a = Math.max(1, (img.height * 2) / 900), iw = img.width;
      for (const [x0, x1] of [[0, 0.34], [0.68, 1]]) {
        fita.drawImage(img, x0 * iw, 0, (x1 - x0) * iw, a, 0, 0, 6, 1);
        g.drawImage(fita.canvas, 0, 0, 6, 1, f.x + x0 * f.w, 0, (x1 - x0) * f.w, f.y + 1);
      }
      g.drawImage(img, 0.34 * iw, 0, 0.34 * iw, a, f.x + 0.34 * f.w, 0, 0.34 * f.w, f.y + 1);
    }
    g.drawImage(img, f.x, f.y, f.w, f.h);
    g.globalAlpha = 1;
  }

  function desenhar(agora) {
    sujo = false;
    const s = clamp(scrollY / alcance);
    if (vit.pan) { vit.x = -vit.pan * inOut(seg(s, 0.87, 0.97)); vitrine.style.left = vit.x.toFixed(1) + 'px'; }
    interfaceEm(s);

    const [k, t] = filmeEm(s, agora);
    const pos = Math.min(ULT[k], t * FPS), i = Math.floor(pos + 1e-4), frac = pos - i > 0.02 ? pos - i : 0;

    // pré-busca: 3 atrás, 8 à frente no sentido do scroll; nas emendas, o quadro vizinho
    const dir = s >= (desenhar.s || 0) ? 1 : -1; desenhar.s = s;
    const lista = [];
    const por = (kk, n) => { if (n >= 0 && n <= ULT[kk]) lista.push([kk, n]); };
    por(k, i); por(k, i + 1);
    for (let d = 1; d <= 8; d++) por(k, i + d * dir);
    for (let d = 1; d <= 3; d++) por(k, i - d * dir);
    if (k === 'a') { por('a', FIM_A); for (let d = 0; d < 6; d++) por('b', d); }
    if (k === 'b') { if (t < 0.9) por('a', FIM_A); if (t > 3) { por('b', FIM_B); for (let d = 0; d < 6; d++) por('c', d); } }
    if (k === 'c') { if (t < 0.9) por('b', FIM_B); if (t > 2) por('c', FIM_C); }
    pedir(lista);

    let img = perto(k, i);
    const prox = frac ? pegar(k, i + 1) : null;
    if (!img) img = ultimoBitmap;
    const chave = [s.toFixed(5), pos.toFixed(2), img ? cacheId(img) : 'still', prox ? 1 : 0, pouso ? 1 : 0].join();
    if (chave === ultimaChave) return;
    ultimaChave = chave;
    if (img) ultimoBitmap = img;

    const k2 = inOut(seg(s, 0.02, 0.14));
    const f = moldura(k2);
    const land = inOut(seg(s, 0.75, 0.85));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (land > 0 && img) {
      const kk = (0.151 * vit.w) / (0.346 * f.w);
      const alvoX = vit.x + 0.4155 * vit.w, alvoY = vit.y + 0.808 * vit.h - (0.833 - 0.53) * f.h * kk;
      const e = lerp(1, kk, land), fw = f.w * e, fh = f.h * e;
      const mx = lerp(f.x + 0.493 * f.w, alvoX, land), my = lerp(f.y + 0.53 * f.h, alvoY, land);
      const r = { x: mx - 0.493 * fw, y: my - 0.53 * fh, w: fw, h: fh };
      ctx.clearRect(0, 0, W, H);
      const recorte = pouso ? smooth(seg(land, 0, 0.12)) : 0;
      const halo = pouso ? 1 - smooth(seg(land, 0.12, 0.6)) : 1;
      if (halo > 0.004) {
        // recorte elíptico suave, que se fecha ao redor do burger enquanto ele voa
        if (camada.width !== cv.width || camada.height !== cv.height) { camada.width = cv.width; camada.height = cv.height; }
        const m = lerp(3, 1, clamp(land * 3)), rx = 0.2 * fw * m, ry = 0.36 * fh * m;
        cx2.setTransform(dpr, 0, 0, dpr, 0, 0);
        cx2.globalCompositeOperation = 'source-over';
        cx2.clearRect(0, 0, W, H);
        pintar(cx2, img, 1, r, false);
        cx2.globalCompositeOperation = 'destination-in';
        cx2.save(); cx2.translate(mx, my); cx2.scale(rx, ry);
        const g = cx2.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, '#000'); g.addColorStop(0.8, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
        cx2.fillStyle = g; cx2.fillRect(-9, -9, 18, 18); cx2.restore();
        ctx.globalAlpha = halo;
        ctx.drawImage(camada, 0, 0, W, H);
        ctx.globalAlpha = 1;
      }
      if (recorte) pintar(ctx, pouso, recorte, r, false);
      return;
    }

    ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
    if (!img) { if (still.complete && still.naturalWidth) { pintar(ctx, still, 1, f, true); bordas(f); } return; }
    pintar(ctx, img, 1, f, true);
    if (prox) pintar(ctx, prox, frac, f, true);
    // emenda entre clipes
    if (t < 0.5 && (k === 'b' || k === 'c')) {
      const ant = k === 'b' ? pegar('a', FIM_A) : pegar('b', FIM_B);
      pintar(ctx, ant, 1 - smooth(t / 0.5), f, true);
    }
    bordas(f);
  }
  const ids = new WeakMap(); let nid = 0;
  function cacheId(b) { if (!ids.has(b)) ids.set(b, ++nid); return ids.get(b); }

  function bordas(f) {
    const p = Math.max(40, 0.04 * f.w), x2 = f.x + f.w, y2 = f.y + f.h, T = 'rgba(17,14,9,0)';
    const faixa = (x0, y0, x1, y1, rx, ry, rw, rh) => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, BG); g.addColorStop(1, T);
      ctx.fillStyle = g; ctx.fillRect(rx, ry, rw, rh);
    };
    faixa(f.x, 0, f.x + p, 0, f.x, 0, p, H);
    faixa(x2, 0, x2 - p, 0, x2 - p, 0, p, H);
    faixa(0, y2, 0, y2 - p, 0, y2 - p, W, p);
    ctx.fillStyle = BG;
    if (f.x > 0) ctx.fillRect(0, 0, f.x + 1, H);
    if (x2 < W) ctx.fillRect(x2 - 1, 0, W - x2 + 2, H);
    if (y2 < H) ctx.fillRect(0, y2 - 1, W, H - y2 + 2);
  }

  /* ---------- textos ao longo do scroll ---------- */
  const est = new WeakMap();
  function por(el, o, tr) {
    const a = est.get(el) || {}; o = Math.round(o * 1000) / 1000;
    if (a.o !== o) { el.style.opacity = o; el.style.visibility = o ? 'visible' : 'hidden'; }
    if (tr !== undefined && a.tr !== tr) el.style.transform = tr;
    est.set(el, { o, tr });
  }
  const ty = (v) => `translateY(${v.toFixed(1)}px)`;
  function interfaceEm(s) {
    const o1 = 1 - smooth(seg(s, 0.02, 0.085)), y1 = ty(-seg(s, 0, 0.1) * 60 * u);
    por(u1a, o1, y1); por(u1b, o1, y1); por(rolar, 1 - smooth(seg(s, 0.004, 0.04)));
    const sai = seg(s, 0.6, 0.72);
    por(u2t, smooth(seg(s, 0.06, 0.12)) * (1 - smooth(sai)), ty(26 * u * (1 - outCubic(seg(s, 0.06, 0.13))) - inOut(sai) * 0.28 * H));
    por(u2e, smooth(seg(s, 0.32, 0.36)) * (1 - smooth(sai))); // entra quando a bisnaga já saiu
    labs.forEach((l, i) => {
      const e = seg(s, 0.36 + 0.012 * i, 0.4 + 0.012 * i);
      por(l, smooth(e) * (1 - smooth(seg(s, 0.555, 0.585))));
      l.firstElementChild.style.transform = `scaleX(${lerp(0.2, 1, outCubic(e)).toFixed(3)})`;
    });
    const os = smooth(seg(s, 0.1, 0.14)) * (1 - smooth(seg(s, 0.58, 0.66)));
    setas.forEach((b) => por(b, os));
    tracos.forEach((b, i) => b.classList.toggle('on', i === (s < 0.08 ? 0 : 1)));
    por(tracos[0].parentElement, 1 - smooth(seg(s, 0.68, 0.76)));
    por(vitrine, smooth(seg(s, 0.765, 0.845)));
    const e3 = seg(s, 0.8, 0.88);
    por(u3t, smooth(e3), ty(30 * u * (1 - outCubic(e3))));
    tags.forEach((b, i) => { const e = seg(s, 0.83 + 0.01 * i, 0.89 + 0.01 * i); por(b, smooth(e), ty(10 * (1 - outCubic(e)))); });
  }

  /* ---------- carga ---------- */
  const still = new Image();
  let pouso = null;
  if (!vivo) { estatico(); acordar(); return; }

  still.onload = marcar;
  still.src = 'assets/img/filme-inicio.webp';
  addEventListener('scroll', acordar, { passive: true });
  addEventListener('scroll', () => { sujo = true; }, { passive: true });
  new ResizeObserver(medir).observe(palco);
  MQ.addEventListener('change', medir);
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) { ultimaChave = ''; marcar(); } }).observe(inicio);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => { if (e.matches) { if (lenis) lenis.destroy(); lenis = null; if (vivo) estatico(); } });

  const irPara = (s) => BRASA.ir(s * alcance, 0, 1.2);
  $('.seta.ant').onclick = () => irPara(0.3);
  $('.seta.prox').onclick = () => irPara(0.41);

  document.fonts.ready.then(() => {
    medir();
    $$('.reveal').forEach((el, i) => {
      el.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }],
        { duration: 1000, delay: 150 + 80 * i, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' });
    });
    setTimeout(() => $$('.reveal').forEach((el) => { el.style.opacity = 1; }), 2600);
  });

  const im = new Image();
  im.src = 'assets/img/pouso.webp';
  im.decode().then(() => { pouso = im; marcar(); }, () => {});

  const comecar = () => { if (!introIni) { introIni = performance.now(); marcar(); } };
  try {
    worker = new Worker('js/filme-worker.js');
    const limite = setTimeout(() => { if (blobs.a.length < 20) estatico(); else comecar(); }, 15000);
    worker.onerror = () => { clearTimeout(limite); if (vivo) estatico(); };
    worker.onmessage = ({ data: m }) => {
      if (!vivo) return;
      if (m.tipo === 'quadro') { blobs[m.key][m.i] = m.blob; if (m.i < 3 || !ultimoBitmap || m.i === ULT[m.key]) marcar(); else bombear(); }
      if (m.tipo === 'fim' && m.key === 'a') { clearTimeout(limite); comecar(); }
      if (m.tipo === 'fim') { marcar(); if (m.key === 'c') { worker.terminate(); worker = null; } }
      if (m.tipo === 'erro') { clearTimeout(limite); estatico(); }
    };
    const p = (n) => new URL(`assets/film/${n}.mp4`, document.baseURI).href;
    for (const key of ['a', 'b', 'c']) worker.postMessage({ key, url: p(key), w: FW, h: FH, ultimo: ULT[key] });
  } catch (e) { estatico(); }
})();
