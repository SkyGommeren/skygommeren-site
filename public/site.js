{
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const home = $('home'), page = $('page');

// The four sections, in order, with the picture and caption each one shows on the opening screen.
const sections = [
  { id: 'cinematography', name: 'Cinematography', img: 'images/frames/life.jpg', cap: ['Life Is Not Fair, J3Mob', 'Director of Photography'] },
  { id: 'directing', name: 'Directing', img: 'images/frames/before.jpg', cap: ['Before It All Ends', 'Director'] },
  { id: 'photography', name: 'Photography', img: 'images/home/forest.jpg', cap: ['Siskiyou, 2026', 'Nikon Coolpix L5'] },
  { id: 'drawings', name: 'Drawings', img: 'images/home/sketchwall.jpg', dim: 0.45, cap: ['Marker, pencil and pen', '34 drawings'] }
];
const inSection = (id) => projects.filter((p) => p.sec === id);
const isFilm = (p) => p.sec === 'cinematography' || p.sec === 'directing';
const count = (p) => p.items.length + (p.sec === 'drawings' ? ' drawings' : ' photos');
const line = (p) => isFilm(p)
  ? `${p.artist ? p.artist + '. ' : ''}${p.kind}${p.year ? ', ' + p.year : ''}${p.tag ? '. ' + p.tag : ''}`
  : p.sec === 'photography' && p.year ? `${p.year}, ${count(p)}` : count(p);

/* ---------- lines that flicker on, each line as one piece ---------- */
const rnd = (a, b) => a + Math.random() * (b - a);
const tube = (from, to, long = 0.6) => `tube${'ABC'[Math.floor(Math.random() * 3)]} ${long}s linear ${rnd(from, to).toFixed(2)}s both`;
const light = (el, from = 0, to = 0.35, long = 0.6) => {
  if (calm.matches) return;
  if (!el.querySelector(':scope > .lit')) el.innerHTML = `<span class="lit">${el.innerHTML}</span>`;
  const s = el.firstElementChild;
  s.style.animation = 'none';
  void s.offsetWidth;
  s.style.animation = tube(from, to, long);
};
const soft = (el, name) => {
  if (calm.matches) return;
  if (!el.querySelector(':scope > .lit')) el.innerHTML = `<span class="lit">${el.innerHTML}</span>`;
  const s = el.firstElementChild;
  s.style.animation = 'none';
  void s.offsetWidth;
  s.style.animation = `${name} .5s ease-out`;
};
const rest = (root) => root.querySelectorAll('[style*="tube"]').forEach((s) => { s.style.animation = ''; });

/* ---------- opening screen ---------- */
// Phones and tablets start with the first section open. With a mouse, sections open on hover.
const startOpen = matchMedia('(hover: none), (max-width: 760px)').matches ? 0 : -1;
let current = 0, opened = startOpen;
$('pics').innerHTML = sections.map((s, i) => `<img src="${s.img}" alt="" ${i ? '' : 'class="on"'} style="filter:${s.dim ? `brightness(${s.dim})` : 'none'}">`).join('') + '<img id="peek" alt="">';
$('list').innerHTML = sections.map((s, i) => `<div class="group"><h2><button class="opt" type="button" data-i="${i}" aria-expanded="false" aria-controls="drop${i}" data-letters>${s.name}</button></h2>
<div class="drop" id="drop${i}"><div><ul>${inSection(s.id).map((p) => `<li><a href="#p-${p.id}" data-p="${p.id}"><span>${esc(p.title)}</span></a></li>`).join('')}</ul></div></div></div>`).join('');
const groups = [...$('list').children], opts = groups.map((g) => g.querySelector('.opt')), pics = [...$('pics').children];
const caption = (a) => { $('cap').innerHTML = a.map((t) => `<span data-letters>${esc(t)}</span>`).join('<br>'); };
const paint = () => {
  opts.forEach((o, i) => { o.classList.toggle('on', i === current); o.setAttribute('aria-expanded', i === opened); });
  groups.forEach((g, i) => g.classList.toggle('open', i === opened));
  pics.forEach((p, i) => p.classList.toggle('on', i === current));
  caption(sections[current].cap);
};
const peek = (p) => {
  const pic = $('peek');
  pic.src = p.img;
  pic.style.filter = `brightness(${sections[current].dim || 0.72})`;
  pic.style.objectPosition = p.pos || '';
  pic.classList.add('on');
  caption([line(p), isFilm(p) ? p.role : p.kind]);
};
let busyUntil = 0, before = [], still = null;
const openSection = (i) => {
  busyUntil = performance.now() + 320;
  before = opts.map((o) => o.getBoundingClientRect());
  still = null;
  current = i;
  opened = i;
  paint();
  soft(opts[i], 'wake');
  if (!calm.matches) groups[i].querySelectorAll('li span').forEach((s) => { s.style.animation = 'none'; void s.offsetWidth; s.style.animation = tube(0, 0.3); });
};
// Hover. Lists differ in height, so titles can slide under a mouse that is standing still.
// While they slide, go by where the titles were when the mouse set off. Afterwards, a title that
// slid under the mouse only opens once the mouse has clearly moved again.
let spot = null, waiting = 0, aim = null;
const hover = () => {
  waiting = 0;
  if (!spot) return;
  const left = busyUntil - performance.now();
  if (left > 0) { waiting = setTimeout(hover, left); return; }
  const [x, y, sliding] = spot;
  spot = null;
  if (sliding) {
    const i = before.findIndex((r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
    if (i >= 0 && i !== opened) openSection(i);
    still = [x, y];
    aim = [x, y];
    return;
  }
  const o = document.elementFromPoint(x, y)?.closest('.opt');
  if (!o || +o.dataset.i === opened) { still = null; return; }
  if (still && Math.hypot(x - still[0], y - still[1]) < 24) return;
  openSection(+o.dataset.i);
  still = [x, y];
  aim = [x, y];
};
$('list').addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || (!e.movementX && !e.movementY)) return;
  const sliding = performance.now() < busyUntil;
  spot = [e.clientX, e.clientY, sliding];
  if (!waiting) hover();
});
$('list').addEventListener('pointerleave', () => { spot = null; });
// A title can slide away as its list opens, leaving a project name or another title under a mouse
// that has not really moved. A click there still means the section that was just opened.
$('list').addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  if (performance.now() < busyUntil) aim = [e.clientX, e.clientY];
  else if (aim && Math.hypot(e.clientX - aim[0], e.clientY - aim[1]) > 8) aim = null;
});
$('list').addEventListener('click', (e) => {
  if (!aim || !e.detail || opened < 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  e.stopPropagation();
  aim = null;
  location.hash = sections[opened].id;
}, true);
opts.forEach((o, i) => {
  let mouse = false;
  o.addEventListener('pointerdown', (e) => { mouse = e.pointerType === 'mouse'; });
  // Coming back to the section that is already open: flicker again, but not while things slide.
  o.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && opened === i && performance.now() > busyUntil + 500) soft(o, 'waver'); });
  o.addEventListener('click', (e) => {
    const byMouse = mouse && e.detail > 0;
    mouse = false;
    // A mouse click goes to the section's page (hover already opened its list).
    // With touch or keys, the first press opens the list and the second goes to the page.
    if (byMouse || opened === i) location.hash = sections[i].id;
    else openSection(i);
  });
});
$('list').querySelectorAll('.drop a').forEach((a) => {
  const p = projects.find((x) => x.id === a.dataset.p);
  a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') peek(p); });
  a.addEventListener('pointerleave', () => paint());
  a.addEventListener('focus', () => { if (a.matches(':focus-visible')) peek(p); });
  a.addEventListener('blur', () => paint());
});
paint();

// Plays once, when the site is opened on the home page. A click skips it.
const intro = () => {
  if (calm.matches) return;
  document.querySelectorAll('.top [data-letters], #home [data-letters]').forEach((el) => light(el, 0, 0.68, 1));
  const lines = $('menuOpen').children;
  if (opened >= 0) groups[opened].querySelectorAll('li span').forEach((s) => { s.style.animation = tube(0, 0.68, 1); });
  const icon = tube(0, 0.68, 1);
  [...lines].forEach((l) => { l.style.animation = icon; });
  $('globe').firstElementChild.style.animation = tube(0, 0.68, 1);
  $('back').classList.add('warm');
  const done = () => {
    clearTimeout(timer);
    removeEventListener('pointerdown', done, true);
    $('back').classList.remove('warm');
    rest(document.querySelector('.top')); rest(home); rest($('menuOpen'));
    $('globe').firstElementChild.style.animation = '';
  };
  const timer = setTimeout(done, 1700);
  addEventListener('pointerdown', done, true);
};

/* ---------- section and project pages ---------- */
const small = (src) => src.replace(/\.jpg$/, '-sm.jpg');
const pic = (src, alt, sizes, pos = '', pale = false) => {
  const plain = /frames\/|blue-pen-cover/.test(src);
  return `<img src="${src}" ${plain ? '' : `srcset="${small(src)} 700w, ${src} 2000w" sizes="${sizes}"`} alt="${esc(alt)}" loading="lazy" ${pos ? `style="object-position:${pos}"` : ''} ${pale ? 'data-light' : ''}>`;
};
const card = (p, r) => `<a class="card" href="#p-${p.id}" style="--r:${r}">${pic(p.img, '', '(max-width:760px) 90vw, 45vw', p.pos, p.sec === 'drawings')}<b>${esc(p.title)}</b><span>${esc(line(p))}</span></a>`;
const row = (ps, rs) => `<div class="row">${ps.map((p, i) => card(p, rs[i])).join('')}</div>`;
const layouts = {
  cinematography: (a) => row([a[0]], [2.42]) + row([a[1], a[2]], [1.76, 1.61]) + row(a.slice(3), a.slice(3).map(() => 1.78)),
  directing: (a) => row([a[0]], [2.2]) + row(a.slice(1), a.slice(1).map(() => 1.78)),
  drawings: (a) => row(a, a.map(() => 0.8)),
  photography: (a) => row(a.slice(0, 2), [1.2, 1.2]) + row(a.slice(2), a.slice(2).map(() => 0.8))
};
const sectionPage = (s) => `<h1>${s.name}</h1><div class="rows">${layouts[s.id](inSection(s.id))}</div>`;

// Similar projects. Films: same artist first, then same kind, then same section. Photos and drawings: the next ones in their own section.
const similar = (p) => {
  const all = projects.filter((x) => x !== p);
  if (isFilm(p)) {
    const score = (x) => (p.artist && x.artist === p.artist ? 4 : 0) + (x.kind === p.kind ? 2 : 0) + (x.sec === p.sec ? 1 : 0);
    return all.filter(isFilm).map((x) => [score(x), x]).sort((a, b) => b[0] - a[0]).slice(0, 3).map((x) => x[1]);
  }
  const same = inSection(p.sec), i = same.indexOf(p);
  return [...same.slice(i + 1), ...same.slice(0, i)].slice(0, 3);
};
const moreTitle = (p) => p.sec === 'photography' ? 'More photo series' : p.sec === 'drawings' ? 'More drawings' : 'Similar projects';
const photos = (p) => `<div class="photos${p.items.every((x) => x[1] > 1.5) ? ' wide' : ''}"${p.tall ? ` style="--tall:${p.tall}px"` : ''}>${p.items.map(([n, r, big], k) => `<button type="button"${big ? ' class="full"' : ''} data-k="${k}" style="--r:${r}" aria-label="Open image ${k + 1} of ${p.items.length}">${pic(`${p.dir}/${n}.jpg`, `${p.title}, image ${k + 1}`, `(max-width:760px) ${r > 1 || big ? 90 : 45}vw, ${r > 1 ? 34 : big ? 30 : 20}vw`, '', p.sec === 'drawings')}</button>`).join('')}</div>`;
const watch = (p) => 'https://www.youtube.com/watch?v=' + encodeURIComponent(p.yt);
const projectPage = (p) => {
  const s = sections.find((x) => x.id === p.sec);
  const top = `<a class="pageback" href="#${s.id}">← ${s.name}</a><h1>${esc(p.title)}</h1>`;
  const more = similar(p);
  const end = `<section class="more"><h2>${moreTitle(p)}</h2><div class="three">${more.map((x) => card(x, isFilm(x) ? 1.78 : 0.8)).join('')}</div></section>`;
  if (!isFilm(p)) return `<article class="proj">${top}<p class="meta">${p.year ? p.year + ', ' : ''}${count(p)}<br><span>${esc(p.kind)}</span></p>${photos(p)}</article>${end}`;
  return `<article class="proj">${top}<p class="meta">${esc(line(p))}<br><span>${esc(p.role)}</span></p>
<a class="video" href="${watch(p)}" data-yt="${esc(p.yt)}" aria-label="Play ${esc(p.title)}"><img src="${p.img}" alt="Frame from ${esc(p.title)}"><span class="go"><svg width="20" height="22" viewBox="0 0 20 22" aria-hidden="true"><path d="M0 0v22l20-11z" fill="currentColor"/></svg>Play</span></a>
<p class="yt"><a href="${watch(p)}" target="_blank" rel="noopener">Watch on YouTube</a></p>
${p.text ? `<p class="say">${esc(p.text)}</p>` : ''}
${p.items.length ? `<section class="block"><h2>Behind the scenes</h2>${photos(p)}</section>` : ''}</article>${end}`;
};

/* ---------- moving between pages ---------- */
const places = {};
let key = null, back = false, shown = null;
history.scrollRestoration = 'manual';
addEventListener('scroll', () => { if (key !== null) places[key] = scrollY; }, { passive: true });
addEventListener('click', (e) => { if (e.target.closest('a[href^="#"]')) back = false; }, true);
const route = () => {
  const h = location.hash.slice(1), first = key === null, keep = back;
  back = true;
  closeMenu(false);
  if ($('viewer').open) $('viewer').close();
  const s = sections.find((x) => x.id === h), p = h.startsWith('p-') && projects.find((x) => x.id === h.slice(2));
  key = null;
  shown = p || null;
  home.hidden = !!(s || p);
  page.hidden = !home.hidden;
  document.title = (p ? p.title + ' — ' : s ? s.name + ' — ' : '') + 'Sky Gommeren' + (p || s ? '' : ' — Cinematographer');
  if (s || p) {
    page.innerHTML = p ? projectPage(p) : sectionPage(s);
    light(page.querySelector('h1'));
    page.querySelectorAll('h2').forEach((el) => seen.observe(el));
    if (!first) page.focus({ preventScroll: true });
  } else {
    page.innerHTML = '';
    if (first && h !== 'about') intro();
  }
  key = h;
  scrollTo(0, keep && !first ? places[h] || 0 : h === 'about' ? $('about').offsetTop + 20 : 0);
  tone();
};
const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { seen.unobserve(e.target); light(e.target); } }), { threshold: 0.5 });
addEventListener('hashchange', route);
// Already home: the symbol and the name go back to the top and close any open list.
document.querySelector('.top').addEventListener('click', (e) => {
  if (!e.target.closest('a') || home.hidden) return;
  current = 0; opened = startOpen; paint();
  scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
});

// YouTube plays inside the page on the real site. Inside a Claude preview other sites cannot be framed, so the link opens YouTube.
const canFrame = !/claude/.test(location.hostname);
page.addEventListener('click', (e) => {
  const v = e.target.closest('.video[data-yt]');
  if (v && canFrame && !e.metaKey && !e.ctrlKey) {
    e.preventDefault();
    const box = document.createElement('div');
    box.className = 'video';
    box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${v.dataset.yt}?autoplay=1&rel=0" title="${esc(shown.title)}" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    v.replaceWith(box);
    box.firstChild.focus();
  }
  const b = e.target.closest('.photos button');
  if (b) view(+b.dataset.k, true);
});

/* ---------- photo viewer ---------- */
let at = 0;
const view = (k, open) => {
  const n = shown.items.length;
  at = (k + n) % n;
  $('vimg').src = `${shown.dir}/${shown.items[at][0]}.jpg`;
  $('vimg').alt = `${shown.title}, image ${at + 1}`;
  $('vcount').textContent = `${at + 1} of ${n}`;
  if (open) $('viewer').showModal();
};
$('vprev').onclick = () => view(at - 1);
$('vnext').onclick = () => view(at + 1);
$('vclose').onclick = () => $('viewer').close();
$('viewer').addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') view(at - 1); if (e.key === 'ArrowRight') view(at + 1); });
let sx = 0, sy = 0;
$('viewer').addEventListener('touchstart', (e) => { sx = e.touches.length === 1 ? e.touches[0].clientX : NaN; sy = e.touches[0].clientY; }, { passive: true });
$('viewer').addEventListener('touchend', (e) => { const t = e.changedTouches[0], dx = t.clientX - sx; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(t.clientY - sy) * 1.5) view(at + (dx < 0 ? 1 : -1)); });

/* ---------- menu ---------- */
$('nav').innerHTML = [['home', 'Home'], ...sections.map((s) => [s.id, s.name]), ['about', 'About']].map(([h, t]) => `<a href="#${h}">${t}</a>`).join('') + '<a href="mailto:skyler.gommeren@gmail.com">Contact</a>';
const openMenu = () => {
  $('side').hidden = $('veil').hidden = false;
  $('menuOpen').setAttribute('aria-expanded', 'true');
  document.documentElement.style.overflow = 'hidden';
  $('nav').querySelectorAll('a').forEach((a) => light(a));
  $('menuClose').focus({ preventScroll: true });
};
function closeMenu(focus = true) {
  if ($('side').hidden) return;
  $('side').hidden = $('veil').hidden = true;
  $('menuOpen').setAttribute('aria-expanded', 'false');
  document.documentElement.style.overflow = '';
  if (focus) $('menuOpen').focus({ preventScroll: true });
}
$('menuOpen').onclick = openMenu;
$('menuClose').onclick = $('veil').onclick = () => closeMenu();
$('nav').addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (!a) return;
  if (a.hash && a.hash === location.hash) { e.preventDefault(); closeMenu(false); scrollTo(0, a.hash === '#about' ? $('about').offsetTop + 20 : 0); } else if (!a.hash) closeMenu();
});
$('side').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeMenu();
  if (e.key !== 'Tab') return;
  const f = [...$('side').querySelectorAll('a,button')], edge = e.shiftKey ? f[0] : f[f.length - 1];
  if (document.activeElement === edge) { e.preventDefault(); (e.shiftKey ? f[f.length - 1] : f[0]).focus(); }
});

// The three lines turn black while they pass over a pale drawing.
function tone() {
  const x = innerWidth - 52, y = 42;
  $('menuOpen').classList.toggle('dark', [...page.querySelectorAll('img[data-light]')].some((m) => { const b = m.getBoundingClientRect(); return b.top < y && b.bottom > y && b.left < x && b.right > x; }));
}
addEventListener('scroll', tone, { passive: true });
addEventListener('resize', tone);

route();
}
