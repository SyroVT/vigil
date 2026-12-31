// The GIF picker: type, click one, done. It opens over the card page. Nothing is downloaded or kept; the card plays the GIF from KLIPY.
function gifs(which) {
  const name = which === 'banner' ? 'banner' : 'profile picture', d = h('dialog', { class: 'gifs', 'aria-label': `Pick a GIF for your ${name}`, onclose: () => { clearTimeout(wait); turn++; d.remove(); } }); let wait, turn = 0;
  const shut = btn('x', 'Close', () => d.close()), top = (...k) => h('div', { class: 'top' }, ...k, shut);
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  const own = () => h('button', { class: 'b', onclick: () => { d.close(); run('pickMe', which); } }, ic('image'), 'Use my own GIF or picture');
  function key() {
    const box = h('input', { class: 'field', type: 'password', placeholder: 'KLIPY key', 'aria-label': 'KLIPY key', onkeydown: e => { if (e.key === 'Enter') go(); } }), note = h('p', { class: 'dim', role: 'status' }), b = h('button', { class: 'b go', onclick: () => go() }, 'Connect');
    const go = async () => { b.disabled = true; note.textContent = 'Checking the key'; const r = await api.run('gifKey', [box.value.trim()]); if (!d.isConnected) return; b.disabled = false; if (r.error) note.textContent = r.error; else grid(); };
    d.classList.add('short'); d.replaceChildren(top(h('h2', { class: 'grow' }, 'Turn on GIF search')), h('div', { class: 'keyed' }, h('p', {}, 'GIFs come from KLIPY, the same place Discord gets them. It needs a free key of your own, once.'),
      h('ol', { class: 'steps' }, h('li', {}, h('button', { class: 'b', onclick: () => run('link', 'https://partner.klipy.com/') }, ic('external-link'), 'Open KLIPY'), ' and make a free account.'), h('li', {}, 'Go to ', h('b', {}, 'API Keys'), ' and press ', h('b', {}, 'Add Platform'), '. Call it Vigil. For the website, Vigil’s GitHub page will do.'), h('li', {}, 'Make a key, copy it, and paste it here.')),
      h('div', { class: 'row' }, box, b), note, h('p', { class: 'dim sm' }, 'The key is encrypted by Windows and stays on this PC. You do not need one to use a GIF you already have.'), own())); box.focus();
  }
  function grid() {
    const q = h('input', { class: 'field', type: 'search', placeholder: 'Search KLIPY', 'aria-label': 'Search KLIPY', maxlength: 100 }), rows = h('div', { class: 'rows' }), note = h('p', { class: 'dim', role: 'status' }), end = h('i'), list = h('div', { class: 'list' }, rows, note, end); d.classList.remove('short'); let page = 0, more = true, busy = false;
    const load = async () => {
      if (busy || !more) return; busy = true; const me = turn; note.textContent = page ? '' : 'Looking'; const r = await api.run('gifs', [q.value, page + 1]); if (me !== turn) return; busy = false;
      if (r.error) { more = false; note.replaceChildren(r.error, ' ', h('button', { class: 'b', onclick: () => { more = true; load(); } }, 'Try again')); return; }
      if (r.ok.key) return key(); page++; more = r.ok.more;
      rows.append(...r.ok.items.map(g => h('button', { class: 'g', style: `flex:${g.ratio} 1 ${Math.round(g.ratio * 118)}px`, title: g.title, 'aria-label': g.title, onclick: () => run('gifUse', which, g).then(() => d.close()).catch(() => {}) }, h('img', { src: g.thumb, alt: '', loading: 'lazy', draggable: 'false' }))));
      note.textContent = rows.children.length ? '' : more ? '' : 'Nothing found. Try another word.'; eye.unobserve(end); eye.observe(end);
    };
    const eye = new IntersectionObserver(e => { if (e[0].isIntersecting) load(); }, { root: list, rootMargin: '200px' });
    // Each pause in typing is one search. A new key only has 100 an hour, so it waits for a real pause.
    const fresh = () => { clearTimeout(wait); turn++; page = 0; more = true; busy = false; rows.replaceChildren(); list.scrollTop = 0; load(); };
    q.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(fresh, 600); }); q.addEventListener('keydown', e => { if (e.key === 'Enter') fresh(); });
    d.replaceChildren(top(h('label', { class: 'grow find' }, ic('search'), q)), list, h('div', { class: 'foot' }, own(), h('span', { class: 'dim sm' }, 'Powered by KLIPY'), h('button', { class: 'b', style: 'margin-left:auto', onclick: key }, 'Change key'))); q.focus(); load();
  }
  document.body.append(d); d.showModal(); st.gifs ? grid() : key();
}
