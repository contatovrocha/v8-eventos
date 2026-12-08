/* ===================== Live do ROI =====================
   Módulo independente: tabelas lives, live_likes, live_comments, live_views e live_reminders.
   Não altera o feed, os stories nem nenhuma outra função do app. */
Object.assign(P, {
  live: '<rect x="2.5" y="5" width="19" height="13" rx="3"/><path d="M10 9v5l4.3-2.5z" fill="currentColor"/><path d="M8 21h8"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  play: '<path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/>',
  fire: '<path d="M12 3c1 3 4 4.5 4 8.5a4 4 0 0 1-8 0c0-1.6.7-2.7 1.6-3.6.2 1.3.9 2.1 1.9 2.1-.4-2.4-.2-4.6.5-7z"/>',
  send: '<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>',
  cam: '<rect x="2.5" y="6" width="13" height="12" rx="3"/><path d="m15.5 10.5 6-3.5v10l-6-3.5"/>',
  hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4a1.5 1.5 0 0 1 3 0v7M14 11V5.5a1.5 1.5 0 0 1 3 0V14c0 4-2.5 7-6.5 7-2.6 0-4.2-1.3-5.6-3.4L3 14.6a1.5 1.5 0 0 1 2.4-1.8L8 15.5"/>',
});
const LIVE_CATS = ['Vendas', 'Gestão', 'Liderança', 'Marketing', 'Finanças', 'IA e tecnologia', 'Networking', 'Jurídico', 'Outros'];
let LIVE_TAB = 'ao', LIVE_CAT = '', LIVE_Q = '', LIVE_CH = null, LIVE_CH_AT = '';

/* aceita youtube.com/watch?v=, youtu.be/, /live/, /shorts/, /embed/ ou o próprio código */
function ytId(u) {
  u = String(u || '').trim(); if (/^[A-Za-z0-9_-]{11}$/.test(u)) return u;
  try { const x = new URL(/^https?:/i.test(u) ? u : 'https://' + u); const host = x.hostname.replace(/^www\.|^m\./, '');
    if (host === 'youtu.be') return (x.pathname.split('/')[1] || '').slice(0, 20) || null;
    if (!/(^|\.)youtube(-nocookie)?\.com$/.test(host)) return null;
    if (x.searchParams.get('v')) return x.searchParams.get('v');
    const m = x.pathname.match(/\/(live|shorts|embed|v)\/([A-Za-z0-9_-]{6,20})/); return m ? m[2] : null;
  } catch (_) { return null; }
}
const ytThumb = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
const liveCover = (l) => l.cover_url || (l.youtube_id ? ytThumb(l.youtube_id) : HERO_IMG);
const isMeet = (l) => l.kind === 'meeting';
const nfmt = (n) => { n = Number(n || 0); return n >= 1000 ? (n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' : String(n); };
const WD = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

async function liveList() {
  const { data, error } = await sb.rpc('live_list'); if (error) throw error;
  const get = await loadProfiles(data.map((l) => l.host_id));
  return data.map((l) => ({ ...l, host: l.host_id ? get(l.host_id) : { full_name: l.host_name || 'Clube do RØI' } }));
}
const hostName = (l) => l.host_name || (l.host && l.host.full_name) || 'Clube do RØI';

/* ---------- tela principal ---------- */
async function viewLive(tab) {
  if (['ao', 'alta', 'todas'].includes(tab)) LIVE_TAB = tab;
  const v = shell('', `<header class="lv-h"><h1>Live do ROI<small>Conhecimento que gera conexões e resultados</small></h1>
      ${can('content') ? `<button class="lv-add" id="lvadd" aria-label="Nova live">${I('plus')}</button>` : ''}</header>
    <nav class="lv-tabs">${[['ao', '<i class="lv-dot"></i>Ao vivo agora'], ['alta', 'Em alta'], ['todas', 'Todas']].map(([k, t]) => `<a href="#/live/${k}" class="${LIVE_TAB === k ? 'on' : ''}">${t}</a>`).join('')}</nav>
    <div id="lvbody">${spinner()}</div>`, { noTop: true });
  if ($('#lvadd')) $('#lvadd').onclick = () => liveEditor();
  const all = await liveList();
  const box = $('#lvbody'); if (!box) return;
  const now = all.filter((l) => l.status === 'live');
  if (!now.length) $('.lv-dot', v) && $('.lv-dot', v).classList.add('off');
  if (LIVE_TAB === 'ao') return liveTabNow(box, all, now);
  const past = all.filter((l) => l.status !== 'scheduled' && (!isMeet(l) || l.status === 'live'));
  if (LIVE_TAB === 'alta') {
    const since = Date.now() - 30 * 864e5;
    const rank = past.filter((l) => new Date(l.starts_at) > since || l.status === 'live').sort((a, b) => (b.views * 2 + b.likes * 3 + b.comments * 2) - (a.views * 2 + a.likes * 3 + a.comments * 2) || new Date(b.starts_at) - new Date(a.starts_at)).slice(0, 20);
    box.innerHTML = rank.length ? `<p class="small muted lv-sub">${I('fire', 14)} As mais assistidas pelos membros nos últimos 30 dias</p><div class="lv-grid">${rank.map((l, i) => liveCard(l, i + 1)).join('')}</div>`
      : empty('live', 'Ainda não há lives assistidas nos últimos 30 dias.');
    return;
  }
  const cats = [...new Set(past.map((l) => l.category).filter(Boolean))];
  box.innerHTML = `<label class="search" style="margin-bottom:12px">${I('search')}<input id="lvq" placeholder="Buscar live ou palestrante" value="${h(LIVE_Q)}"></label>
    ${cats.length ? `<div class="chips lv-chips"><button class="chip ${LIVE_CAT ? '' : 'on'}" data-c="">Todas</button>${cats.map((c) => `<button class="chip ${LIVE_CAT === c ? 'on' : ''}" data-c="${h(c)}">${h(c)}</button>`).join('')}</div>` : ''}
    <div id="lvgrid"></div>`;
  const draw = () => { const q = LIVE_Q.toLowerCase();
    const list = past.filter((l) => (!LIVE_CAT || l.category === LIVE_CAT) && (!q || [l.title, hostName(l), l.category, l.description].join(' ').toLowerCase().includes(q)));
    $('#lvgrid').innerHTML = list.length ? `<div class="lv-grid">${list.map((l) => liveCard(l)).join('')}</div>` : empty('live', past.length ? 'Nenhuma live encontrada.' : 'As lives publicadas aparecem aqui.'); };
  $('#lvq').oninput = debounce((e) => { LIVE_Q = e.target.value; draw(); }, 200);
  $$('[data-c]', box).forEach((b) => (b.onclick = () => { LIVE_CAT = b.dataset.c; $$('[data-c]', box).forEach((x) => x.classList.toggle('on', x === b)); draw(); }));
  draw();
}
function liveCard(l, rank) {
  return `<a class="lv-gi" href="#/live-ver/${l.id}"><img src="${h(liveCover(l))}" alt="" loading="lazy">
    <div class="tp">${rank ? `<span class="rk">${rank}</span>` : '<span></span>'}${l.status === 'live' ? `<span class="lv-onair sm">${isMeet(l) ? 'ENCONTRO' : 'AO VIVO'}</span>` : l.category ? `<span class="du">${h(l.category)}</span>` : ''}</div>
    <div class="bt"><b>${h(l.title)}</b><small class="ell" style="display:block;color:#cfcfd4;margin-top:3px">${h(hostName(l))}</small>
      <small class="st"><span>${I('eye')} ${nfmt(l.views)}</span><span>${I('heart')} ${nfmt(l.likes)}</span><span>${I('msg')} ${nfmt(l.comments)}</span></small></div></a>`;
}
function liveTabNow(box, all, now) {
  const next = all.filter((l) => l.status === 'scheduled').sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at));
  const big = (l) => `<a class="lv-big" href="#/live-ver/${l.id}"><img src="${h(liveCover(l))}" alt="">
    <div class="tl"><span class="lv-onair">● ${isMeet(l) ? 'ENCONTRO AO VIVO' : 'AO VIVO'}</span><span class="lv-views" data-watch="${l.id}">${I('eye')} ${nfmt(l.views)}</span></div>
    <div class="cap"><div class="lv-host"><span class="lv-ring">${av(l.host, 'sm')}</span><div class="grow" style="min-width:0"><b class="ell">${h(hostName(l))}</b>${l.category ? `<small>${h(l.category)}</small>` : ''}</div></div>
      <h2>${h(l.title)}</h2>
      <div class="lv-stats"><span>${I('heart')} ${nfmt(l.likes)}</span><span>${I('msg')} ${nfmt(l.comments)}</span></div>
      <span class="btn btn-gold btn-block">${isMeet(l) ? `${I('cam')} Entrar no encontro` : `${I('play')} Entrar na live`}</span></div></a>`;
  box.innerHTML = `${now.length ? now.map(big).join('<div style="height:14px"></div>')
      : `<div class="lv-none">${I('live', 30)}<b>Nenhuma live no ar agora</b><span class="small muted">Quando uma live começar, você recebe o aviso no celular.</span>${can('content') ? `<button class="btn btn-gold btn-sm" style="margin-top:14px" onclick="liveEditor()">${I('plus')} Nova live</button>` : ''}</div>`}
    ${next.length ? `<div class="sec"><h3>Próximas lives</h3></div>${next.map((l) => { const d = new Date(l.starts_at);
      return `<div class="lv-next"><a class="dt" href="#/live-ver/${l.id}"><b>${String(d.getDate()).padStart(2, '0')}</b><small>${d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '').toUpperCase()}</small></a>
        <a class="t grow" href="#/live-ver/${l.id}"><b>${h(l.title)}</b><small>${isMeet(l) ? 'Encontro online · ' : ''}${h(hostName(l))} · ${WD[d.getDay()]}, ${ftime(d)}</small></a>
        <button class="btn ${l.reminded ? 'btn-line' : 'btn-ghost'} btn-sm" data-rem="${l.id}" data-on="${l.reminded ? 1 : ''}">${I(l.reminded ? 'check' : 'bell')} ${l.reminded ? 'Avisaremos' : 'Avisar'}</button></div>`; }).join('')}` : ''}`;
  $$('[data-rem]', box).forEach((b) => (b.onclick = () => liveRemind(b)));
  liveSubscribe(() => { if ((location.hash.split('/')[1] || '') === 'live') viewLive(); });
}
async function liveRemind(b) {
  const id = b.dataset.rem, on = !b.dataset.on;
  const { error } = on ? await sb.from('live_reminders').insert({ live_id: id, user_id: S.user.id }) : await sb.from('live_reminders').delete().match({ live_id: id, user_id: S.user.id });
  if (error && !/duplicate/.test(error.message)) return toast(errMsg(error), true);
  b.dataset.on = on ? 1 : ''; b.className = `btn ${on ? 'btn-line' : 'btn-ghost'} btn-sm`; b.innerHTML = `${I(on ? 'check' : 'bell')} ${on ? 'Avisaremos' : 'Avisar'}`;
  if (on) toast('Você recebe um aviso 15 minutos antes');
}
/* atualiza a lista quando uma live entra no ar ou termina */
function liveSubscribe(cb) {
  if (LIVE_CH) { sb.removeChannel(LIVE_CH); LIVE_CH = null; }
  LIVE_CH_AT = location.hash;
  LIVE_CH = sb.channel('lives-' + Date.now()).on('postgres_changes', { event: '*', schema: 'public', table: 'lives' }, debounce(cb, 400)).subscribe();
}
window.addEventListener('hashchange', () => { if (location.hash === LIVE_CH_AT) return; if (LIVE_CH) { sb.removeChannel(LIVE_CH); LIVE_CH = null; } if (!/^#\/live-ver\//.test(location.hash)) document.body.classList.remove('lv-watching'); });

/* ---------- assistir: vídeo + comentários e curtidas em tempo real ---------- */
async function viewLiveWatch(id) {
  const v = shell('', spinner(), { noTop: true });
  const all = await liveList(); const l = all.find((x) => x.id === id);
  if (!l) { v.innerHTML = empty('live', 'Esta live não está mais disponível.') + `<a class="btn btn-ghost btn-block" href="#/live">Voltar para a Live do ROI</a>`; return; }
  document.body.classList.add('lv-watching');
  sb.from('live_views').insert({ live_id: id, user_id: S.user.id }).then(() => {});
  const sched = l.status === 'scheduled'; const d = new Date(l.starts_at);
  v.innerHTML = `<div class="lv-w">
    <div class="lv-wt"><button class="lv-x" onclick="history.length>1?history.back():go('#/live')" aria-label="Fechar">${I('back')}</button>
      <span class="lv-ring">${av(l.host, 'sm')}</span><div class="grow" style="min-width:0"><b class="ell">${h(hostName(l))}</b><small class="ell">${h(l.title)}</small></div>
      ${l.status === 'live' ? '<span class="lv-onair sm">AO VIVO</span>' : ''}<span class="lv-views" id="lvnow" title="Assistindo agora">${I('eye')} <i>${nfmt(l.views)}</i></span>
      ${can('content') ? `<button class="lv-x" id="lvmore" aria-label="Opções">${I('more')}</button>` : ''}</div>
    <div class="lv-player ${isMeet(l) && !sched ? 'lv-meet' : ''}" id="lvplayer">${sched ? `<div class="lv-wait" style="background-image:url('${h(liveCover(l))}')"><div><span class="eyebrow">${isMeet(l) ? 'Encontro online agendado' : 'Live agendada'}</span><h3>${h(l.title)}</h3><p>${WD[d.getDay()]}, ${d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' })} às ${ftime(d)}</p>
        <button class="btn ${l.reminded ? 'btn-line' : 'btn-gold'} btn-sm" data-rem="${l.id}" data-on="${l.reminded ? 1 : ''}">${I(l.reminded ? 'check' : 'bell')} ${l.reminded ? 'Avisaremos' : 'Avisar'}</button></div></div>`
      : isMeet(l) ? (l.status === 'live' ? `<div class="lv-join" style="background-image:url('${h(liveCover(l))}')"><div>${I('cam', 30)}<h3>Encontro online</h3><p>Entre com câmera e microfone. O microfone começa desligado.</p>
          <button class="btn btn-gold" id="lvjoin">${I('cam')} Entrar no encontro</button></div></div>` : `<div class="lv-join" style="background-image:url('${h(liveCover(l))}')"><div><h3>Encontro encerrado</h3><p>Obrigado a todos que participaram.</p></div></div>`)
      : `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(l.youtube_id)}?autoplay=1&playsinline=1&rel=0&modestbranding=1" title="${h(l.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`}</div>
    <div class="lv-info"><h2>${h(l.title)}</h2>${l.description ? `<p class="small muted">${h(l.description)}</p>` : ''}</div>
    <div class="lv-feed"><div class="lv-cms" id="lvcms"><div class="small muted" style="text-align:center;padding:18px">Carregando comentários…</div></div>
      <div class="lv-side"><button id="lvlike" class="${l.liked ? 'on' : ''}" aria-label="Curtir">${I('heart')}<span>${nfmt(l.likes)}</span></button>
        <button id="lvcm" aria-label="Comentar">${I('msg')}<span id="lvcmn">${nfmt(l.comments)}</span></button>
        ${isMeet(l) && l.status === 'live' ? `<button id="lvhand" aria-label="Levantar a mão">${I('hand')}<span>Mão</span></button>` : ''}
        <button id="lvshare" aria-label="Compartilhar">${I('share')}<span>Enviar</span></button></div>
      <div class="lv-hearts" id="lvhearts"></div></div>
    <form class="lv-bar" id="lvform"><input id="lvin" maxlength="500" placeholder="Comente…" autocomplete="off" enterkeyhint="send">
      ${['❤️', '👏', '🔥'].map((e) => `<button type="button" class="emo" data-e="${e}">${e}</button>`).join('')}<button class="lv-send" aria-label="Enviar">${I('send')}</button></form></div>`;
  $$('[data-rem]', v).forEach((b) => (b.onclick = () => liveRemind(b)));
  if ($('#lvmore')) $('#lvmore').onclick = () => liveAdminSheet(l);
  if ($('#lvjoin')) $('#lvjoin').onclick = () => withBtn($('#lvjoin'), async () => {
    const r = await fn('live-room', { action: 'join', live_id: id });
    const src = r.url + (r.url.includes('?') ? '&' : '?') + 't=' + encodeURIComponent(r.token);
    $('#lvplayer').innerHTML = `<iframe src="${h(src)}" title="Encontro online" allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write" allowfullscreen></iframe>`;
    $('#lvplayer').classList.add('in');
  });
  let liked = l.liked, likes = Number(l.likes), cms = [];
  const cmBox = $('#lvcms');
  const drawCms = async () => { const get = await loadProfiles(cms.map((c) => c.author_id));
    cmBox.innerHTML = cms.length ? cms.map((c) => { const p = get(c.author_id);
      return `<div class="lv-cm">${av(p, 'sm')}<div class="grow" style="min-width:0"><b>${h(p.full_name)}</b><span>${h(c.content)}</span></div>
        ${c.author_id === S.user.id || can('content') ? `<button class="lv-del" data-del="${c.id}" aria-label="Apagar">${I('x')}</button>` : ''}</div>`; }).join('')
      : `<div class="small muted lv-first">Seja o primeiro a comentar.</div>`;
    $('#lvcmn').textContent = nfmt(cms.length); cmBox.scrollTop = cmBox.scrollHeight;
    $$('[data-del]', cmBox).forEach((b) => (b.onclick = async () => { const { error } = await sb.from('live_comments').delete().eq('id', b.dataset.del); if (error) return toast(errMsg(error), true); cms = cms.filter((c) => c.id !== b.dataset.del); drawCms(); }));
  };
  const { data: c0 } = await sb.from('live_comments').select('*').eq('live_id', id).order('created_at', { ascending: false }).limit(200);
  cms = (c0 || []).reverse(); drawCms();
  const heart = (e = '❤️') => { const hb = $('#lvhearts'); if (!hb) return; const s = document.createElement('span'); s.textContent = e;
    s.style.left = (Math.random() * 26 - 13) + 'px'; s.style.animationDuration = (2.2 + Math.random()) + 's'; hb.appendChild(s); setTimeout(() => s.remove(), 3400); };
  const setLike = () => { const b = $('#lvlike'); b.classList.toggle('on', liked); $('span', b).textContent = nfmt(likes); };
  $('#lvlike').onclick = async () => { liked = !liked; likes += liked ? 1 : -1; setLike(); if (liked) { heart(); heart(); }
    const { error } = liked ? await sb.from('live_likes').insert({ live_id: id, user_id: S.user.id }) : await sb.from('live_likes').delete().match({ live_id: id, user_id: S.user.id });
    if (error && !/duplicate/.test(error.message)) { liked = !liked; likes += liked ? 1 : -1; setLike(); toast(errMsg(error), true); } };
  $('#lvcm').onclick = () => $('#lvin').focus();
  if ($('#lvhand')) $('#lvhand').onclick = () => { const b = $('#lvhand'); if (b.classList.contains('on')) return; b.classList.add('on'); send('✋ levantou a mão'); setTimeout(() => b.classList.remove('on'), 60000); };
  $('#lvshare').onclick = async () => { const url = APP_URL + '#/live-ver/' + id;
    if (navigator.share) { try { await navigator.share({ title: l.title, text: 'Live do ROI: ' + l.title, url }); } catch (_) {} }
    else { try { await navigator.clipboard.writeText(url); toast('Link copiado'); } catch (_) { toast(url); } } };
  const send = async (txt) => { txt = String(txt || '').trim(); if (!txt) return;
    const { data, error } = await sb.from('live_comments').insert({ live_id: id, author_id: S.user.id, content: txt.slice(0, 500) }).select().single();
    if (error) return toast(errMsg(error), true);
    if (!cms.some((c) => c.id === data.id)) { cms.push(data); drawCms(); } };
  $('#lvform').onsubmit = (e) => { e.preventDefault(); const i = $('#lvin'); const t = i.value; i.value = ''; send(t); };
  $$('[data-e]', v).forEach((b) => (b.onclick = () => { heart(b.dataset.e); send(b.dataset.e); }));
  // tempo real: comentários, curtidas e quem está assistindo agora
  if (LIVE_CH) sb.removeChannel(LIVE_CH);
  LIVE_CH_AT = location.hash;
  const ch = LIVE_CH = sb.channel('live-' + id, { config: { presence: { key: S.user.id } } });
  ch
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'live_comments', filter: `live_id=eq.${id}` }, (p) => { if (!cms.some((c) => c.id === p.new.id)) { cms.push(p.new); drawCms(); } })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'live_comments' }, (p) => { if (p.old && cms.some((c) => c.id === p.old.id)) { cms = cms.filter((c) => c.id !== p.old.id); drawCms(); } })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'live_likes', filter: `live_id=eq.${id}` }, (p) => { if (p.new.user_id !== S.user.id) { likes++; setLike(); heart(); } })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'live_likes' }, (p) => { if (p.old && p.old.live_id === id && p.old.user_id !== S.user.id) { likes = Math.max(0, likes - 1); setLike(); } })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'lives', filter: `id=eq.${id}` }, (p) => { if (p.new.status !== l.status || p.new.youtube_id !== l.youtube_id) viewLiveWatch(id); })
    .on('presence', { event: 'sync' }, () => { const n = Object.keys(ch.presenceState()).length; const el = $('#lvnow i'); if (el && l.status === 'live') el.textContent = nfmt(n); })
    .subscribe((st) => { if (st === 'SUBSCRIBED' && l.status === 'live') ch.track({ at: Date.now() }); });
}

/* ---------- administração: nova live, editar, iniciar, encerrar e excluir ---------- */
function liveAdminSheet(l) {
  sheet(`<h2>${h(l.title)}</h2><div class="list" style="margin-top:6px">
      ${l.status === 'scheduled' ? `<button class="it" data-a="start">${I('live')}<b class="grow">Iniciar agora</b></button>` : ''}
      ${l.status === 'live' ? `<button class="it" data-a="end">${I('check')}<b class="grow">${isMeet(l) ? 'Encerrar encontro (fecha a sala para todos)' : 'Encerrar live (fica gravada em Todas)'}</b></button>` : ''}
      <button class="it" data-a="edit">${I('edit')}<b class="grow">Editar</b></button>
      <button class="it" data-a="del" style="color:var(--bad)">${I('trash')}<b class="grow">Excluir live</b></button></div>`, (el, close) => {
    $$('[data-a]', el).forEach((b) => (b.onclick = async () => { close(); const a = b.dataset.a;
      if (a === 'edit') return liveEditor(l);
      if (a === 'del') { if (!(await confirmSheet('Excluir live?', 'A live, as curtidas e os comentários serão apagados.', 'Excluir', true))) return;
        if (isMeet(l)) await fn('live-room', { action: 'end', live_id: l.id }).catch(() => {});
        const { error } = await sb.from('lives').delete().eq('id', l.id); if (error) return toast(errMsg(error), true); toast('Live excluída'); return go('#/live'); }
      if (a === 'end' && isMeet(l)) { try { await fn('live-room', { action: 'end', live_id: l.id }); } catch (e) { toast(errMsg(e), true); } }
      const patch = a === 'start' ? { status: 'live', starts_at: new Date().toISOString() } : { status: 'recorded', ended_at: new Date().toISOString() };
      const { error } = await sb.from('lives').update(patch).eq('id', l.id); if (error) return toast(errMsg(error), true);
      if (a === 'start' && isMeet(l)) await fn('live-room', { action: 'create', live_id: l.id }).catch((e) => toast(errMsg(e), true));
      toast(a === 'start' ? 'No ar. Os membros foram avisados.' : isMeet(l) ? 'Encontro encerrado' : 'Live encerrada'); viewLiveWatch(l.id); }));
  });
}
async function liveEditor(l = null) {
  if (!can('content')) return;
  const { data: mem } = await sb.from('profiles').select('id,full_name').eq('status', 'active').order('full_name').limit(1000);
  let mode = l ? l.status : 'live', cover = null, kind = l ? (l.kind || 'youtube') : 'youtube';
  const { data: cfg } = await sb.rpc('app_secret_status'); const dailyOn = !!(cfg && cfg.daily);
  const pad = (n) => String(n).padStart(2, '0');
  const loc = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const start = l ? new Date(l.starts_at) : new Date(Date.now() + 864e5);
  sheet(`<h2>${l ? 'Editar live' : 'Nova live'}</h2>
    ${l ? '' : `<div class="lv-kind">${[['youtube', `${I('play', 14)} Vídeo do YouTube`], ['meeting', `${I('cam', 16)} Encontro online`]].map(([k, t]) => `<button type="button" data-k="${k}" class="${kind === k ? 'on' : ''}">${t}</button>`).join('')}</div>`}
    <p class="small muted" id="kinddesc" style="margin:-4px 0 12px"></p>
    <div class="lv-seg">${[['live', '<i class="lv-dot"></i> Ao vivo agora', 'Transmitindo no YouTube'], ['scheduled', `${I('cal', 15)} Agendar`, 'Aparece em Próximas lives'], ['recorded', `${I('play', 14)} Gravada`, 'Live que já aconteceu']]
      .map(([k, t, s]) => `<button type="button" data-m="${k}" class="${mode === k ? 'on' : ''}"><b>${t}</b><small>${s}</small></button>`).join('')}</div>
    <form id="lvf">${field('title', 'Título', l ? l.title : '', 'text', 'maxlength="140" placeholder="Ex.: Vendas consultivas para o mercado premium"')}
      <div class="f" id="ytf"><label>Link da live no YouTube</label><input name="yt" value="${l ? 'https://youtu.be/' + h(l.youtube_id) : ''}" placeholder="Cole o link do YouTube" inputmode="url"><div class="err"></div><div class="lv-ok" id="ytok"></div></div>
      <div class="f" id="whenf" style="${mode === 'scheduled' ? '' : 'display:none'}"><label>Data e horário</label><input name="when" type="datetime-local" value="${loc(start)}"><div class="err"></div><div class="small muted" id="whenwd" style="margin-top:6px"></div></div>
      <div class="f"><label>Palestrante</label><input name="host" list="lvhosts" value="${h(l ? hostName(l) : '')}" placeholder="Nome do membro ou convidado"><datalist id="lvhosts">${(mem || []).map((m) => `<option value="${h(m.full_name)}">`).join('')}</datalist><div class="err"></div></div>
      ${selectField('category', 'Tema', [['', 'Sem tema'], ...LIVE_CATS.map((c) => [c, c])], l ? l.category : '')}
      ${field('description', 'Descrição (opcional)', l ? l.description : '', 'textarea', 'maxlength="2000" rows="3"')}
      <div class="f"><label>Capa</label><div class="lv-cv"><img id="cvpv" src="${l ? h(liveCover(l)) : ''}" alt="" ${l ? '' : 'hidden'}><label class="btn btn-ghost btn-sm">${I('image')} ${l && l.cover_url ? 'Trocar capa' : 'Escolher capa'}<input type="file" accept="image/*" hidden id="cvin"></label></div><div class="small muted" style="margin-top:6px">Sem capa, usamos a imagem do próprio vídeo.</div></div>
      <button class="btn btn-gold btn-block" id="lvpub" style="margin-top:8px">${l ? 'Salvar' : 'Publicar live'}</button></form>`, (el, close) => {
    const f = $('#lvf', el);
    const wd = () => { const d = new Date(f.elements.when.value); $('#whenwd', el).textContent = isNaN(d) ? '' : `${WD[d.getDay()]}, ${d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })} às ${ftime(d)}`; };
    f.elements.when.oninput = wd; wd();
    const setKind = () => { const m = kind === 'meeting';
      $('#ytf', el).style.display = m ? 'none' : ''; const rec = $('[data-m=recorded]', el); rec.style.display = m ? 'none' : '';
      if (m && mode === 'recorded') $('[data-m=live]', el).click();
      $('[data-m=live] small', el).textContent = m ? 'A sala abre agora' : 'Transmitindo no YouTube';
      $('#kinddesc', el).innerHTML = m ? (dailyOn ? 'Sala de vídeo dentro do app: os membros entram com câmera e microfone.' : `<span style="color:var(--warn)">A sala de vídeo ainda não foi configurada. ${isSuper() ? 'Salve a chave do Daily em Administração > Ajustes.' : 'Peça ao Super Admin para configurar.'}</span>`) : 'Transmissão do YouTube: os membros assistem, comentam e curtem.';
      $('.lv-seg', el).classList.toggle('two', m); };
    $$('[data-k]', el).forEach((b) => (b.onclick = () => { kind = b.dataset.k; $$('[data-k]', el).forEach((x) => x.classList.toggle('on', x === b)); setKind(); }));
    $$('[data-m]', el).forEach((b) => (b.onclick = () => { mode = b.dataset.m; $$('[data-m]', el).forEach((x) => x.classList.toggle('on', x === b)); $('#whenf', el).style.display = mode === 'scheduled' ? '' : 'none'; }));
    const chk = () => { const id = ytId(f.elements.yt.value); $('#ytok', el).innerHTML = id ? `${I('check', 14)} Vídeo encontrado` : '';
      if (id && !cover && (!l || !l.cover_url)) { const pv = $('#cvpv', el); pv.src = ytThumb(id); pv.hidden = false; } };
    f.elements.yt.oninput = chk; chk(); setKind();
    f.addEventListener('input', (e) => { const fx = e.target.closest('.f'); if (fx) fx.classList.remove('bad'); });
    $('#cvin', el).onchange = (e) => { cover = e.target.files[0]; if (cover) { const pv = $('#cvpv', el); pv.src = URL.createObjectURL(cover); pv.hidden = false; } };
    f.onsubmit = (e) => { e.preventDefault();
      if (!validate(f, { title: (v) => (v.length < 3 ? 'Escreva o título da live' : ''), yt: (v) => (kind === 'meeting' || ytId(v) ? '' : 'Cole um link válido do YouTube'),
        when: (v) => (mode !== 'scheduled' ? '' : !v || isNaN(new Date(v)) ? 'Escolha a data e o horário' : (!l || l.status !== 'scheduled' || new Date(v).getTime() !== new Date(l.starts_at).getTime()) && new Date(v) < new Date() ? 'Escolha um horário no futuro' : '') })) return;
      if (kind === 'meeting' && !dailyOn) return toast('Configure a sala de vídeo antes de criar o encontro', true);
      withBtn($('#lvpub', el), async () => { const d = formData(f);
        const hm = (mem || []).find((m) => m.full_name.trim().toLowerCase() === (d.host || '').toLowerCase());
        const row = { title: d.title, youtube_id: kind === 'meeting' ? null : ytId(d.yt), category: d.category || '', description: d.description || '', host_id: hm ? hm.id : null, host_name: hm ? '' : (d.host || ''), status: mode,
          starts_at: mode === 'scheduled' ? new Date(d.when).toISOString() : (l && l.status === mode ? l.starts_at : new Date().toISOString()),
          ended_at: mode === 'recorded' ? (l && l.ended_at) || new Date().toISOString() : null };
        if (mode === 'scheduled' && (!l || row.starts_at !== l.starts_at)) row.reminded_at = null;
        if (cover) row.cover_url = await upload(cover, 'live');
        if (!l) row.kind = kind;
        const q = l ? sb.from('lives').update(row).eq('id', l.id).select().single() : sb.from('lives').insert({ ...row, created_by: S.user.id }).select().single();
        const { data, error } = await q; if (error) throw error;
        if (kind === 'meeting' && mode === 'live') await fn('live-room', { action: 'create', live_id: data.id }).catch((e) => toast(errMsg(e), true));
        close(); toast(l ? 'Live atualizada' : mode === 'live' ? 'Live publicada. Os membros foram avisados.' : 'Live publicada');
        go('#/live-ver/' + data.id); });
    };
  });
}

/* Quem abre o app com uma live no ar vê: bolinha "AO VIVO" na barra de stories e ponto vermelho no botão Live. */
window.LIVE_NOW = [];
async function liveRefreshOn() {
  const { data } = await sb.from('lives').select('id,title,kind,host_id,host_name,cover_url,youtube_id').eq('status', 'live').order('starts_at', { ascending: false });
  window.LIVE_NOW = data || []; liveNavDot(); return window.LIVE_NOW;
}
function liveNavDot() { $$('.nav a[href="#/live"]').forEach((a) => a.classList.toggle('lvon', window.LIVE_NOW.length > 0)); }
async function liveBubbles(box, cached = false) {
  if (!box) return;
  const list = cached ? window.LIVE_NOW : await liveRefreshOn();
  $$('.lvb', box).forEach((x) => x.parentNode.removeChild(x));
  if (!list.length || !box.isConnected) return;
  const get = await loadProfiles(list.map((l) => l.host_id));
  const html = list.map((l) => { const p = l.host_id ? get(l.host_id) : null;
    const who = isMeet(l) ? 'Encontro' : ((p && p.full_name) || l.host_name || 'Live').split(' ')[0];
    return `<a class="story lvb" href="#/live-ver/${l.id}" aria-label="${h(l.title)}"><div class="ring onair">${p ? av(p) : `<img class="av" src="${h(liveCover(l))}" alt="">`}<i class="lvtag">AO VIVO</i></div><b class="ell">${h(who)}</b><span class="ell">${h(l.title)}</span></a>`; }).join('');
  const mine = $('#mystory', box); if (mine) mine.insertAdjacentHTML('afterend', html); else box.insertAdjacentHTML('afterbegin', html);
}
const liveBoot = setInterval(() => {
  if (!S.me || S.me.status !== 'active') return; clearInterval(liveBoot);
  liveRefreshOn().then(() => { const b = $('#stories'); if (b && !$('.lvb', b)) liveBubbles(b, true); });
  sb.channel('lives-on').on('postgres_changes', { event: '*', schema: 'public', table: 'lives' }, debounce(async () => { await liveRefreshOn(); const b = $('#stories'); if (b) liveBubbles(b, true); }, 500)).subscribe();
  setInterval(liveRefreshOn, 120000);
}, 500);

/* Administração > Ajustes: chave do Daily (sala de vídeo). Só o Super Admin salva; o app nunca lê a chave de volta. */
async function liveKeyCard(box) {
  if (!box || !isSuper()) return;
  const { data: st } = await sb.rpc('app_secret_status'); const on = !!(st && st.daily);
  box.innerHTML = `<div class="sec"><h3>Sala de vídeo (Encontro online)</h3></div><div class="card">
    <div class="row" style="gap:8px;margin-bottom:8px"><span class="badge ${on ? 'ok' : 'warn'}">${on ? 'Configurada' : 'Não configurada'}</span>${on && st.daily_at ? `<span class="small muted">desde ${fdate(st.daily_at)}</span>` : ''}</div>
    <p class="small muted" style="margin-bottom:10px">Crie uma conta gratuita em daily.co, abra <b style="color:#fff">Developers</b> e copie a <b style="color:#fff">API key</b>. Cole aqui: a chave fica guardada no servidor e não aparece para ninguém.</p>
    <form id="dkf"><div class="f"><input name="k" type="password" autocomplete="off" placeholder="${on ? 'Colar nova chave para trocar' : 'Colar a API key do Daily'}"><div class="err"></div></div>
    <button class="btn btn-gold btn-block">${on ? 'Trocar chave' : 'Salvar chave'}</button></form></div>`;
  const f = $('#dkf', box);
  f.onsubmit = (e) => { e.preventDefault(); const k = f.k.value.trim(); if (k.length < 20) return toast('Cole a chave completa', true);
    withBtn($('button', f), async () => { const { error } = await sb.rpc('set_app_secret', { p_name: 'daily_api_key', p_value: k }); if (error) throw error;
      f.k.value = ''; try { await fn('live-room', { action: 'test' }); toast('Chave salva e testada. Encontro online liberado.'); } catch (e2) { toast(errMsg(e2), true); }
      liveKeyCard(box); }); };
}

Object.assign(ROUTES, { live: (t) => viewLive(t), 'live-ver': (id) => viewLiveWatch(id) });
// se o app abriu direto num link da Live antes deste arquivo carregar, mostra a tela certa
if (S.me && /^#\/live/.test(location.hash)) route();
