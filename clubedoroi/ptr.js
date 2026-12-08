/* Puxar para atualizar: no topo de qualquer tela, puxe para baixo e solte para atualizar.
   No Início, atualiza a timeline, os stories e os banners sem recarregar a página. */
(() => {
  const el = document.createElement('div'); el.className = 'ptr';
  el.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/></svg>';
  document.body.appendChild(el);
  const MAX = 110, GO = 68; let y0 = null, x0 = 0, pull = 0, busy = false, horiz = false;
  const blocked = () => !S.me || busy || document.querySelector('.sheet, .sv, .pop-bg, .pub, .sc, .pub-busy, .lb') || document.body.classList.contains('lv-watching');
  const show = (p) => { el.style.transform = `translate(-50%, ${Math.round(p - 50)}px) rotate(${Math.round(p * 3)}deg)`; el.style.opacity = Math.min(1, p / GO); el.classList.toggle('ready', p >= GO); };
  const reset = () => { el.style.transition = 'transform .25s, opacity .25s'; show(0); setTimeout(() => (el.style.transition = ''), 260); };
  addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || top() > 2 || blocked()) return (y0 = null);
    y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; pull = 0; horiz = false;
  }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (y0 === null || horiz) return;
    const dy = e.touches[0].clientY - y0, dx = e.touches[0].clientX - x0;
    if (pull === 0 && Math.abs(dx) > Math.abs(dy)) { horiz = true; return; }
    if (dy <= 0 || top() > 2) { if (pull) { pull = 0; show(0); } return; }
    pull = Math.min(MAX, dy * 0.5); show(pull);
    if (e.cancelable) e.preventDefault();
  }, { passive: false });
  const top = () => Math.max(window.scrollY || 0, (document.scrollingElement || document.documentElement).scrollTop || 0);
  addEventListener('touchend', async () => {
    if (y0 === null) return; y0 = null;
    if (pull < GO) { pull = 0; return reset(); }
    pull = 0; refresh();
  }, { passive: true });
  // tocar em "Início" estando no Início: volta ao topo e atualiza (como no Instagram)
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('.nav a[href="#/feed"]'); if (!a) return;
    if ((location.hash.split('/')[1] || 'feed') !== 'feed' || !document.querySelector('#posts')) return;
    e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); if (!busy) refresh();
  });
  async function refresh() {
    busy = true; el.classList.add('busy'); el.style.transform = 'translate(-50%, 18px)'; el.style.opacity = 1;
    try { if (navigator.vibrate) navigator.vibrate(10); } catch (_) {}
    const t0 = Date.now();
    try {
      const r = location.hash.split('/')[1] || 'feed';
      if (r === 'feed' && document.querySelector('#posts')) { document.querySelector('#posts').dataset.cached = '1'; } if (r === 'feed' && document.querySelector('#posts')) await Promise.all([loadPosts(), loadStories(), loadBanners(), window.renderPushCard ? renderPushCard() : null]);
      else await route();
      if (r === 'feed') setTimeout(() => window.feedToCache && feedToCache(), 1200);
    } catch (_) { toast('Não foi possível atualizar. Confira a internet.', true); }
    await new Promise((ok) => setTimeout(ok, Math.max(0, 500 - (Date.now() - t0))));
    el.classList.remove('busy'); busy = false; reset();
  }
})();
