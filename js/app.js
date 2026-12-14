/* Product by Daniel — interacción: cara con scroll, ojos, halo y logo.
   Sin dependencias. Todo el movimiento respeta prefers-reduced-motion. */
(() => {
  'use strict';
  document.documentElement.classList.add('js');

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const lerp = (a, b, t) => a + (b - a) * t;
  const suave = t => t * t * (3 - 2 * t);
  const limita = (v, a, b) => Math.min(b, Math.max(a, v));

  const cara = $('#cara');
  const halo = $('#halo');
  const cabecera = $('#cabecera');
  const hueco = $('.marca-hueco');
  const ojos = $$('.ojo', cara).map(el => ({ el, iris: $('.iris', el) }));
  const filas = $$('.fila');

  const BASE_W = 400, BASE_H = 530;           // tamaño real del elemento; se escala con transform
  const mqReducido = matchMedia('(prefers-reduced-motion: reduce)');
  const mqMovil = matchMedia('(max-width: 760px)');
  const tactil = matchMedia('(hover: none), (pointer: coarse)').matches;

  let W = 0, H = 0, movil = false, reducido = false;
  let claves = [];                             // posiciones de la cara según el scroll
  let umbralLogo = 0;
  const actual = { x: 0, y: 0, w: 0, giro: 0, op: 1, listo: false };
  const mira = { x: 0, y: 0, activo: false, ultimo: 0 };   // puntero / dedo
  const haloPos = { x: -999, y: -999, tx: -999, ty: -999 };
  let haloTimer = 0;
  let pendiente = true;

  /* ---------- Medidas y claves del scroll ---------- */
  function medir() {
    W = innerWidth; H = innerHeight;
    movil = mqMovil.matches; reducido = mqReducido.matches;
    const top = el => el.getBoundingClientRect().top + scrollY;
    const reto = $('#reto'), exp = $('#experiencia'), pro = $('#proceso');
    const base = movil ? Math.min(W * 0.5, H * 0.3) : Math.min(W * 0.3, H * 0.44);

    const inicio = movil ? { x: W / 2, y: H * 0.07 + 64 + base * (BASE_H / BASE_W) / 2 + 6, w: base, op: 1 }
                         : { x: W * 0.74, y: H * 0.52, w: base, op: 1 };
    const enReto = movil ? { x: W - base * 0.16 * 0.4 + 6, y: H * 0.5, w: base * 0.5, op: 1 }
                         : { x: W * 0.79, y: H * 0.36, w: base * 0.66, op: 1 };
    const expArriba = { x: W / 2, y: H * 0.2, w: movil ? Math.min(W * 0.3, 130) : base * 0.74, op: 1 };
    const expAbajo = { x: W / 2, y: H * 0.8, w: expArriba.w, op: 1 };
    const logo = { x: 16 + 20, y: (movil ? 64 : 72) / 2, w: 40, op: 1 };

    const yReto = top(reto) + reto.offsetHeight / 2 - H / 2;
    const yExpIni = top(exp) - H * 0.6;
    const yExpFin = top(exp) + exp.offsetHeight - H * 0.4;
    const yProA = top(pro) - H * 0.7;
    const yProB = top(pro) - H * 0.3;
    umbralLogo = yProB;

    const lista = [
      [0, inicio], [Math.max(yReto, 60), enReto], [Math.max(yExpIni, yReto + 40), expArriba],
      [Math.max(yExpFin, yExpIni + 200), expAbajo], [Math.max(yProA, yExpFin + 10), expAbajo], [Math.max(yProB, yProA + 120), logo]
    ];
    for (let i = 1; i < lista.length; i++) if (lista[i][0] <= lista[i - 1][0]) lista[i][0] = lista[i - 1][0] + 1;
    claves = lista;
    pendiente = true;
  }

  function objetivoPorScroll(s) {
    if (reducido) {                            // sin parallax: la cara acompaña la página y luego queda de logo
      const a = claves[0][1], l = claves[claves.length - 1][1];
      return s >= umbralLogo ? { ...l, giro: 0 } : { ...a, y: a.y - s, giro: 0 };
    }
    let i = 0;
    while (i < claves.length - 2 && s > claves[i + 1][0]) i++;
    const [s0, a] = claves[i], [s1, b] = claves[i + 1];
    const t = suave(limita((s - s0) / (s1 - s0), 0, 1));
    const enLogo = limita((s - claves[claves.length - 2][0]) / (claves[claves.length - 1][0] - claves[claves.length - 2][0]), 0, 1);
    const bob = Math.sin(s / 170) * 9 * (1 - enLogo);           // sube y baja con el scroll
    return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) + bob, w: lerp(a.w, b.w, t), op: lerp(a.op, b.op, t), giro: 0 };
  }

  /* ---------- Bucle de animación ---------- */
  function cuadro(ahora) {
    const s = scrollY;
    const obj = objetivoPorScroll(s);
    const k = reducido ? 1 : 0.16;
    if (!actual.listo) { Object.assign(actual, obj, { listo: true }); }
    let mueve = false;
    for (const p of ['x', 'y', 'w', 'op']) {
      const d = obj[p] - actual[p];
      if (Math.abs(d) > 0.05) { actual[p] += d * k; mueve = true; } else actual[p] = obj[p];
    }
    const enLogo = s >= umbralLogo - 1 && Math.abs(actual.w - 40) < 3;

    // Mirada: puntero/dedo, o un vaivén tranquilo si nadie la guía
    let gx, gy;
    if (mira.activo && ahora - mira.ultimo < (tactil ? 4500 : 1e9)) { gx = mira.x; gy = mira.y; }
    else if (reducido) { gx = W / 2; gy = H * 0.6; }
    else { gx = W * (0.5 + 0.32 * Math.sin(ahora / 1900)); gy = H * (0.55 + 0.2 * Math.cos(ahora / 2600)); }

    // Inclinación leve de la cara hacia la mirada
    const giroObj = reducido || enLogo ? 0 : limita((gx - actual.x) / W, -1, 1) * 5;
    actual.giro = reducido ? 0 : lerp(actual.giro, giroObj, 0.1);

    const esc = actual.w / BASE_W;
    cara.style.opacity = actual.op.toFixed(3);
    cara.style.transform = `translate3d(${(actual.x - BASE_W / 2).toFixed(2)}px,${(actual.y - BASE_H / 2).toFixed(2)}px,0) rotate(${actual.giro.toFixed(2)}deg) scale(${esc.toFixed(4)})`;
    cara.firstElementChild.style.opacity = enLogo ? 0 : 1;   // el brillo de fondo se apaga como logo

    for (const o of ojos) {
      const r = o.el.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const dx = gx - cx, dy = gy - cy, dist = Math.hypot(dx, dy) || 1;
      const fuerza = Math.min(1, dist / (Math.min(W, H) * 0.35));
      const local = r.width / (esc || 1) / 1;                  // ancho del ojo en px sin escala
      const rx = local * 0.2, ry = (r.height / (esc || 1)) * 0.12;
      const ix = (dx / dist) * rx * fuerza, iy = (dy / dist) * ry * fuerza;
      o.iris.style.setProperty('--ix', ix.toFixed(2) + 'px');
      o.iris.style.setProperty('--iy', iy.toFixed(2) + 'px');
    }

    // Filas de la experiencia: se hacen a un lado cuando la cara pasa por encima
    if (!reducido && s < umbralLogo - H * 0.2) {
      const mitad = actual.w * 0.5 * 1.02 + 6;
      const lim = movil ? 36 : 9999;
      for (const f of filas) {
        const r = f.getBoundingClientRect();
        if (r.bottom < -200 || r.top > H + 200) { continue; }
        const dy = Math.abs((r.top + r.height / 2) - actual.y);
        const alcance = actual.w * 0.62 + r.height / 2 + 10;
        const inf = 1 - suave(limita(dy / alcance, 0, 1));
        f.style.setProperty('--d', Math.min(mitad, lim) * inf * (actual.op) + 'px');
      }
    } else if (reducido) { for (const f of filas) f.style.removeProperty('--d'); }

    // Marca (logo) en la cabecera
    cabecera.classList.toggle('logo-activo', s >= umbralLogo - 1);
    cabecera.classList.toggle('con-fondo', s > 40);

    // Halo
    if (reducido) { haloPos.x = haloPos.tx; haloPos.y = haloPos.ty; }
    else { haloPos.x = lerp(haloPos.x, haloPos.tx, 0.18); haloPos.y = lerp(haloPos.y, haloPos.ty, 0.18); }
    halo.style.transform = `translate3d(${haloPos.x.toFixed(1)}px,${haloPos.y.toFixed(1)}px,0)`;

    pendiente = false;
    requestAnimationFrame(cuadro);              // la mirada y el halo siempre están vivos
    void mueve;
  }

  /* ---------- Entradas: puntero, toque, scroll ---------- */
  function apunta(x, y, tipo) {
    mira.x = x; mira.y = y; mira.activo = true; mira.ultimo = performance.now();
    haloPos.tx = x; haloPos.ty = y;
    if (haloPos.x < -900) { haloPos.x = x; haloPos.y = y; }
    halo.classList.add('activo');
    clearTimeout(haloTimer);
    if (tipo === 'touch') haloTimer = setTimeout(() => halo.classList.remove('activo'), 1100);
  }
  addEventListener('pointermove', e => apunta(e.clientX, e.clientY, e.pointerType), { passive: true });
  addEventListener('pointerdown', e => apunta(e.clientX, e.clientY, e.pointerType), { passive: true });
  addEventListener('touchmove', e => { const t = e.touches[0]; if (t) apunta(t.clientX, t.clientY, 'touch'); }, { passive: true });
  addEventListener('touchstart', e => { const t = e.touches[0]; if (t) apunta(t.clientX, t.clientY, 'touch'); }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => { halo.classList.remove('activo'); });
  document.documentElement.addEventListener('mouseenter', () => { if (!tactil) halo.classList.add('activo'); });
  addEventListener('resize', medir);
  addEventListener('load', medir);
  if ('ResizeObserver' in window) new ResizeObserver(() => medir()).observe(document.body);
  mqReducido.addEventListener?.('change', medir);
  mqMovil.addEventListener?.('change', medir);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir);

  // Parpadeo ocasional
  (function parpadear() {
    if (!reducido) { cara.classList.add('parpadeo'); setTimeout(() => cara.classList.remove('parpadeo'), 130); }
    setTimeout(parpadear, 2800 + Math.random() * 3800);
  })();

  // Aparición suave de tarjetas
  const rev = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } }), { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    rev.forEach(el => io.observe(el));
  } else rev.forEach(el => el.classList.add('visto'));

  // Copiar correo
  const botonCopiar = $('#copiar'), aviso = $('#aviso');
  botonCopiar?.addEventListener('click', async () => {
    const correo = botonCopiar.dataset.correo;
    try { await navigator.clipboard.writeText(correo); aviso.textContent = '¡' + correo + ' copiado al portapapeles!'; }
    catch { aviso.textContent = 'Cópialo a mano: ' + correo; }
    setTimeout(() => { aviso.textContent = ''; }, 3500);
  });

  medir();
  requestAnimationFrame(cuadro);
})();
