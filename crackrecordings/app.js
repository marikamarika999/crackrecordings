const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

const slug = (s) => s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const el = (tag, attrs = {}, ...children) => {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => (k in node ? (node[k] = v) : node.setAttribute(k, v)));
  node.append(...children);
  return node;
};

const photo = (src, name, className = '') => {
  const img = el('img', { alt: name });
  const box = el('div', { className: `ph ${className}`, 'data-ini': name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2) }, img);
  img.onerror = () => box.classList.add('miss');
  if (src) img.src = encodeURI(src);
  else box.classList.add('miss');
  return box;
};

const setPhoto = (box, src, name) => {
  const fresh = photo(src, name, box.className.replace('ph', '').trim());
  box.replaceWith(fresh);
  return fresh;
};

const SOCIALS = { spotify: 'Spotify', apple: 'Apple Music', tiktok: 'TikTok', instagram: 'Instagram', fandom: 'Sunopedia' };
const CATEGORIES = { Vinyl: 'Winyle', CD: 'CD', Cassettes: 'Kasety', Other: 'Inne' };

$('.bg video').src = VIDEO;
$('#year').textContent = new Date().getFullYear();
$$('[data-about]').forEach((box) => setPhoto(box, ABOUT_PHOTOS[box.dataset.about], 'Crack Recordings'));

const names = $('#names');
const peek = $('#peek');

const showPeek = (artist) => {
  setPhoto($('.ph', peek), artist.photo, artist.name);
  $('span', peek).textContent = artist.name;
  peek.href = `#/artist/${slug(artist.name)}`;
};

const renderNames = (order) => {
  const list = order === 'az'
    ? [...ARTISTS].sort((a, b) => a.name.localeCompare(b.name, 'pl'))
    : ARTISTS;
  names.style.setProperty('--n', list.length);
  names.replaceChildren(...list.map((artist) => {
    const link = el('a', { className: 'display', href: `#/artist/${slug(artist.name)}` }, artist.name);
    link.addEventListener('mouseenter', () => showPeek(artist));
    link.addEventListener('focus', () => showPeek(artist));
    return el('li', {}, link);
  }));
  showPeek(list[0]);
};

$$('.sort button').forEach((button) => button.addEventListener('click', () => {
  $$('.sort button').forEach((b) => b.setAttribute('aria-pressed', b === button));
  renderNames(button.dataset.sort);
}));

renderNames('default');

const renderArtist = (artist) => {
  const image = photo(artist.photo, artist.name, 'zoom');
  image.addEventListener('click', () => !image.classList.contains('miss') && openLightbox(artist.photo));

  const links = Object.entries(SOCIALS)
    .filter(([key]) => artist[key])
    .map(([key, label]) => el('a', { className: 'ul', href: artist[key], target: '_blank', rel: 'noopener' }, label));

  $('#artist').replaceChildren(image, el('div', { className: 'info' },
    el('a', { className: 'back', href: '#/artist' }, 'Artists'),
    el('h1', { className: 'display' }, artist.name),
    el('div', { className: 'links' }, ...links),
    el('div', { className: 'text scroll' }, artist.desc || ''),
  ));
};

const track = $('#track');
let category = 'All';

const renderCategories = () => {
  const counts = PRODUCTS.reduce((acc, p) => ({ ...acc, [p.category]: (acc[p.category] || 0) + 1 }), {});
  const tabs = ['All', ...Object.keys(CATEGORIES).filter((c) => counts[c])];

  $('#cats').replaceChildren(...tabs.map((c) => {
    const tab = el('button', { role: 'tab', 'aria-selected': c === category },
      c === 'All' ? 'Wszystko' : CATEGORIES[c],
      el('sup', {}, c === 'All' ? PRODUCTS.length : counts[c]));
    tab.addEventListener('click', () => {
      category = c;
      renderCategories();
      renderProducts();
    });
    return tab;
  }));
};

const renderProducts = () => {
  const items = PRODUCTS.filter((p) => category === 'All' || p.category === category);
  track.replaceChildren(...items.map((p) => el('article', { className: 'item' },
    el('a', { href: `#/merch/${slug(p.name)}` },
      photo(p.photo, p.name),
      el('h3', {}, p.name),
      el('p', {}, p.price, el('span', {}, p.inStock ? 'Dostępne' : 'Wyprzedane')),
    ),
  )));
  track.scrollLeft = 0;
  updateArrows();
};

const updateArrows = () => {
  $('#prev').disabled = track.scrollLeft <= 2;
  $('#next').disabled = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
};

const scrollTrack = (dir) => track.scrollBy({ left: dir * ($('.item', track)?.offsetWidth || 300), behavior: 'smooth' });

$('#prev').addEventListener('click', () => scrollTrack(-1));
$('#next').addEventListener('click', () => scrollTrack(1));
track.addEventListener('scroll', updateArrows, { passive: true });
track.addEventListener('wheel', (e) => {
  if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || track.scrollWidth <= track.clientWidth) return;
  e.preventDefault();
  track.scrollLeft += e.deltaY;
}, { passive: false });
window.addEventListener('resize', updateArrows);

renderCategories();
renderProducts();

const renderProduct = (p) => {
  const button = p.inStock && p.buyUrl
    ? el('a', { className: 'btn', href: p.buyUrl, target: '_blank', rel: 'noopener' }, 'Kup')
    : el('button', { className: 'btn', disabled: true }, 'Wyprzedane');

  $('#product').replaceChildren(photo(p.photo, p.name), el('div', { className: 'info' },
    el('a', { className: 'back', href: '#/merch' }, `Merch / ${CATEGORIES[p.category] || p.category}`),
    el('h1', { className: `display${p.name.length > 34 ? ' long' : ''}` }, p.name),
    el('div', { className: 'buy' }, el('span', { className: 'price' }, p.price), button),
    el('div', { className: 'text scroll' }, p.desc || ''),
  ));
};

const lightbox = $('#lightbox');
const openLightbox = (src) => {
  $('img', lightbox).src = encodeURI(src);
  lightbox.hidden = false;
};
lightbox.addEventListener('click', () => (lightbox.hidden = true));

const TITLES = {
  home: 'Crack Recordings',
  about: 'About',
  artist: 'Artists',
  merch: 'Merch',
  contact: 'Contact',
  regulamin: 'Regulamin',
  prywatnosc: 'Polityka prywatności',
  cookies: 'Polityka cookies',
};

const route = () => {
  const [name = 'home', id] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  const section = TITLES[name] ? name : 'home';
  let page = section;
  let title = TITLES[section];

  if (section === 'artist' && id) {
    const artist = ARTISTS.find((a) => slug(a.name) === id);
    if (artist) {
      renderArtist(artist);
      page = 'artist-detail';
      title = artist.name;
    }
  }

  if (section === 'merch' && id) {
    const product = PRODUCTS.find((p) => slug(p.name) === id);
    if (product) {
      renderProduct(product);
      page = 'merch-detail';
      title = product.name;
    }
  }

  $$('[data-page]', $('main')).forEach((s) => {
    s.hidden = s.dataset.page !== page;
    s.classList.remove('out');
  });
  $$('[data-nav], .toc a').forEach((a) => a.toggleAttribute('aria-current',
    a.dataset.nav === section || a.getAttribute('href') === `#/${section}`));
  $$('.scroll').forEach((s) => (s.scrollTop = 0));

  document.body.dataset.page = page;
  document.title = page === 'home' ? title : `${title} — Crack Recordings`;
  lightbox.hidden = true;
  if (page === 'merch') updateArrows();
};

let leaving = null;
window.addEventListener('hashchange', () => {
  const current = $('[data-page]:not([hidden])', $('main'));
  if (leaving || !current || matchMedia('(prefers-reduced-motion: reduce)').matches) return route();
  current.classList.add('out');
  leaving = setTimeout(() => {
    leaving = null;
    route();
  }, 170);
});

route();

const screamer = $('#screamer');
let audio = null;

const closeScreamer = () => {
  audio?.pause();
  audio = null;
  screamer.hidden = true;
  screamer.replaceChildren();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
};

const playScreamer = ({ video, audio: sound }) => {
  const player = el('video', { src: video, muted: Boolean(sound), playsInline: true });
  player.addEventListener('ended', closeScreamer);
  player.addEventListener('playing', () => {
    if (!sound || audio) return;
    audio = new Audio(sound);
    audio.play().catch(() => {});
  }, { once: true });

  screamer.replaceChildren(player);
  screamer.hidden = false;
  screamer.requestFullscreen?.().catch(() => {});
  player.play().catch(() => screamer.addEventListener('click', () => player.play(), { once: true }));
};

$('#scream').addEventListener('click', (e) => {
  e.preventDefault();
  playScreamer(SCREAMERS.logo);
});
$('#phone').addEventListener('click', () => playScreamer(SCREAMERS.phone));

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!screamer.hidden) return closeScreamer();
  if (!lightbox.hidden) return (lightbox.hidden = true);
  const [section, id] = location.hash.replace(/^#\/?/, '').split('/');
  location.hash = id ? `#/${section}` : '#/';
});

const setTheme = (light) => {
  document.documentElement.classList.toggle('light', light);
  $('meta[name="theme-color"]').content = light ? '#ffffff' : '#000000';
};

setTheme(document.documentElement.classList.contains('light'));
$('#theme').addEventListener('click', () => {
  const light = !document.documentElement.classList.contains('light');
  setTheme(light);
  try { localStorage.setItem('Crack-theme', light ? 'light' : 'dark'); } catch (e) {}
});
