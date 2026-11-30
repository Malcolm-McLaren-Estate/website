const box = document.getElementById('search');
const root = new URL('../', import.meta.url);

if (box) {
  const input = box.querySelector('.search__input');
  const results = box.querySelector('.search__results');
  const openers = [...document.querySelectorAll('.site-header__search, .site-nav__search, .site-menu button.site-menu__link')];
  let opener = null;
  let entries = null;

  const standalone = box.classList.contains('search--page');
  const phone = matchMedia('(max-width: 767px)');
  const path = location.pathname;
  const sections = [
    [/\/pages\/timeline(\.html|\/)/, 'Timeline'],
    [/\/pages\/works(\.html|\/)/, 'Work'],
    [/\/pages\/(gallery|detail)\.html/, 'Archive'],
    [/\/pages\/biography\.html/, 'Biography'],
    [/\/pages\/press\.html/, 'Press'],
  ];
  const asked = new URLSearchParams(location.search).get('scope');
  const section = standalone
    ? sections.find(([, name]) => name === asked)?.[1]
    : sections.find(([pattern]) => pattern.test(path))?.[1];
  let scope = section;

  const page = (path) => new URL(path, root).href;
  const getJson = (file) => fetch(new URL(file, root)).then((response) => (response.ok ? response.json() : null)).catch(() => null);
  const getPage = (file) => fetch(new URL(file, root))
    .then((response) => (response.ok ? response.text() : ''))
    .catch(() => '')
    .then((html) => new DOMParser().parseFromString(html, 'text/html'));
  const clean = (element) => (element?.textContent || '').replace(/\s+/g, ' ').trim();

  const plain = (text) => text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

  const fold = (text) => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[‘’]/g, "'");

  const load = async () => {
    const [eras, works, biography, press] = await Promise.all([
      getJson('data/eras.json'), getJson('data/works.json'), getPage('pages/biography.html'), getPage('pages/press.html'),
    ]);
    const list = [
      ['Biography', 'pages/biography.html'], ['Timeline', 'pages/timeline.html'], ['Archive', 'pages/gallery.html'],
      ['Work', 'pages/works.html'], ['Press', 'pages/press.html'], ['News', 'pages/news.html'],
      ['About', 'pages/about.html'], ['Contact', 'pages/contact.html'], ['Shop', 'pages/shop.html'],
    ].map(([title, path]) => ({ group: 'Pages', title, href: page(path), text: title }));

    biography.querySelectorAll('.biography__text p').forEach((paragraph) => {
      const text = clean(paragraph);
      list.push({ group: 'Biography', title: '', snippet: text, href: page(`pages/biography.html#${paragraph.id}`), text });
    });
    press.querySelectorAll('.quote').forEach((quote) => {
      const text = clean(quote.querySelector('.quote__text'));
      const source = clean(quote.querySelector('.quote__source')).replace(/^—\s*/, '');
      list.push({ group: 'Press', title: source.split(',')[0], snippet: text, href: page(`pages/press.html#${quote.id}`), text: `${text} ${source}` });
    });

    const seen = new Set();
    const addMedia = (data, query) => (data?.media || []).forEach((item) => {
      if (seen.has(item.id)) return;
      seen.add(item.id);
      list.push({
        group: 'Archive',
        title: item.alt,
        href: page(`pages/detail.html?${query}&photo=${item.id}`),
        text: [item.alt, item.description, item.credit, [].concat(item.category || []).join(' ')].join(' '),
      });
    });

    const eraList = eras || [];
    const eraData = await Promise.all(eraList.map((era) => getJson(`data/eras/${era.slug}.json`)));
    eraList.forEach((era, i) => {
      const href = page(era.hasPage ? `pages/timeline/${era.slug}.html` : `pages/timeline.html#era-${era.slug}`);
      const data = eraData[i];
      list.push({ group: 'Timeline', title: `${era.years}: ${era.title}`, href, text: `${era.years} ${era.title} ${data?.events?.length ? '' : plain(data?.intro || '')}` });
      (data?.events || []).forEach((event) => event.text.forEach((paragraph, k) => {
        const text = plain(paragraph);
        const at = era.hasPage ? `${href}#e${event.date}-${k}` : href;
        list.push({ group: 'Timeline', title: event.date, snippet: text, href: at, text: `${event.date} ${text}` });
      }));
    });

    const projects = works?.projects || [];
    projects.forEach((project) => list.push({
      group: 'Work',
      title: `${project.title}, ${project.years}`,
      href: page(project.hasPage ? `pages/works/${project.slug}.html` : `pages/works.html#${project.slug}`),
      text: `${project.title} ${project.years} ${project.type || ''} ${(project.fields || []).join(' ')}`,
    }));

    eraList.forEach((era, i) => addMedia(eraData[i], `era=${era.slug}`));
    const withPage = projects.filter((project) => project.hasPage);
    const workData = await Promise.all(withPage.map((project) => getJson(`data/works/${project.slug}.json`)));
    withPage.forEach((project, i) => addMedia(workData[i], `work=${project.slug}`));
    const workPages = await Promise.all(withPage.map((project) => getPage(`pages/works/${project.slug}.html`)));
    withPage.forEach((project, i) => workPages[i].querySelectorAll('.era__intro, .era__facts').forEach((paragraph) => {
      paragraph.querySelectorAll('br').forEach((line) => line.replaceWith(' '));
      const text = clean(paragraph);
      const hash = paragraph.id ? `#${paragraph.id}` : '';
      list.push({ group: 'Work', title: project.title, snippet: text, href: page(`pages/works/${project.slug}.html${hash}`), text: `${project.title} ${text}` });
    }));

    return list.map((entry) => ({ ...entry, folded: fold(entry.text) }));
  };

  const snippetFor = (text, word) => {
    const at = fold(text).indexOf(word);
    if (at < 0 || text.length <= 160) return text;
    const start = Math.max(0, text.lastIndexOf(' ', Math.max(0, at - 60)));
    const end = text.indexOf(' ', Math.min(text.length, start + 160));
    const part = text.slice(start, end < 0 ? undefined : end).trim();
    return `${start > 0 ? '…' : ''}${part}${end < 0 || part.endsWith('…') ? '' : '…'}`;
  };

  const render = (query) => {
    const words = fold(query).split(/\s+/).filter(Boolean);
    results.replaceChildren();
    if (!entries || query.trim().length < 2) return;
    const found = entries.filter((entry) => (!scope || entry.group === scope) && words.every((word) => entry.folded.includes(word)));
    if (!found.length) {
      const empty = document.createElement('p');
      empty.className = 'search__empty';
      empty.textContent = scope ? `No results in ${scope}. ` : 'No results';
      if (scope) {
        const all = document.createElement('button');
        all.className = 'search__all';
        all.type = 'button';
        all.textContent = 'Search the whole site';
        all.addEventListener('click', () => setScope(null));
        empty.append(all);
      }
      results.append(empty);
      return;
    }
    ['Pages', 'Biography', 'Timeline', 'Work', 'Archive', 'Press'].forEach((group) => {
      const items = found.filter((entry) => entry.group === group).slice(0, 12);
      if (!items.length) return;
      const section = document.createElement('section');
      section.className = 'search__group';
      const label = document.createElement('h2');
      label.className = 'search__label';
      label.textContent = group;
      const list = document.createElement('ul');
      list.className = 'search__list';
      items.forEach((entry) => {
        const link = document.createElement('a');
        link.className = 'search__link';
        link.href = entry.href;
        if (entry.title) {
          const title = document.createElement('span');
          title.className = 'search__title';
          title.textContent = entry.title;
          link.append(title, ' ');
        }
        if (entry.snippet) link.append(snippetFor(entry.snippet, words[0]));
        const item = document.createElement('li');
        item.append(link);
        list.append(item);
      });
      section.append(label, list);
      results.append(section);
    });
  };

  const scopeButtons = [...box.querySelectorAll('.search__scope .switcher__link')].map((button) => [button, button.dataset.scope || null]);
  const setScope = (next, focus = true) => {
    scope = next;
    scopeButtons.forEach(([button, value]) => {
      if (value === scope) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    render(input.value);
    if (focus) input.focus();
  };
  scopeButtons.forEach(([button, value]) => {
    if (section && value && value !== section) button.closest('li').remove();
    button.addEventListener('click', () => setScope(value));
  });
  setScope(section || null, false);

  const close = ({ fromHistory = false } = {}) => {
    if (box.hidden) return;
    box.hidden = true;
    opener?.focus({ preventScroll: true });
    if (!fromHistory && history.state?.search) history.back();
  };

  const open = (button) => {
    const menuButton = document.querySelector('.site-header__menu');
    if (document.getElementById('site-menu')?.hidden === false) menuButton?.click();
    opener = menuButton && button.closest('.site-menu') ? menuButton : button;
    box.hidden = false;
    if (!history.state?.search) history.pushState({ search: true }, '');
    input.focus();
    if (!entries) {
      load().then((list) => {
        entries = list;
        render(input.value);
      });
    }
  };

  const start = () => {
    if (entries) return;
    load().then((list) => {
      entries = list;
      render(input.value);
    });
  };

  if (standalone) {
    openers.forEach((button) => button.addEventListener('click', () => {
      if (document.getElementById('site-menu')?.hidden === false) document.querySelector('.site-header__menu')?.click();
      input.focus();
    }));
    box.querySelector('.search__close').addEventListener('click', () => {
      if (document.referrer.startsWith(location.origin) && history.length > 1) history.back();
      else location.href = page('index.html');
    });
    input.focus();
    start();
  } else {
    openers.forEach((button) => button.addEventListener('click', () => {
      if (phone.matches) location.href = `${page('pages/search.html')}${section ? `?scope=${section}` : ''}`;
      else open(button);
    }));
    box.querySelector('.search__close').addEventListener('click', () => close());
    window.addEventListener('popstate', () => close({ fromHistory: true }));
    document.addEventListener('click', (event) => {
      const target = event.target.closest('.site-header a, .site-header button');
      if (box.hidden || !target || openers.includes(target)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const fromHistory = history.state?.search;
      close({ fromHistory: true });
      if (!fromHistory) {
        target.click();
        return;
      }
      window.addEventListener('popstate', () => target.click(), { once: true });
      history.back();
    }, true);
    if (history.state?.search) history.replaceState(null, '');
  }

  input.addEventListener('input', () => render(input.value));

  const mark = (target, words) => {
    document.querySelectorAll('.search__mark').forEach((strong) => strong.replaceWith(...strong.childNodes));
    const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const folded = fold(node.data);
      const hits = words.flatMap((word) => {
        const found = [];
        for (let at = folded.indexOf(word); at >= 0; at = folded.indexOf(word, at + word.length)) found.push([at, at + word.length]);
        return found;
      }).sort((a, b) => a[0] - b[0]);
      if (!hits.length) return;
      const parts = [];
      let from = 0;
      hits.forEach(([start, end]) => {
        if (start < from) return;
        parts.push(node.data.slice(from, start));
        const strong = document.createElement('strong');
        strong.className = 'search__mark';
        strong.textContent = node.data.slice(start, end);
        parts.push(strong);
        from = end;
      });
      parts.push(node.data.slice(from));
      node.replaceWith(...parts);
    });
  };

  const markLater = (id, words) => {
    const find = () => {
      const target = document.getElementById(id);
      if (target) mark(target, words);
      return target;
    };
    if (find()) return;
    const observer = new MutationObserver(() => {
      if (find()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => observer.disconnect(), 5000);
  };

  const storage = (action) => {
    try {
      return action();
    } catch {
      return null;
    }
  };

  const saved = storage(() => JSON.parse(sessionStorage.getItem('search-mark')));
  storage(() => sessionStorage.removeItem('search-mark'));
  if (saved && saved.path === location.pathname && location.hash) markLater(location.hash.slice(1), saved.words);

  results.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link) return;
    box.hidden = true;
    const url = new URL(link.href);
    const words = fold(input.value).split(/\s+/).filter(Boolean);
    const target = url.hash && document.getElementById(url.hash.slice(1));
    if (url.pathname === location.pathname && target) {
      event.preventDefault();
      history.replaceState(null, '', url.hash);
      mark(target, words);
      target.scrollIntoView();
      return;
    }
    storage(() => sessionStorage.setItem('search-mark', JSON.stringify({ path: url.pathname, words })));
  });
  document.addEventListener('keydown', (event) => {
    if (box.hidden) return;
    if (event.key === 'Escape') {
      event.stopImmediatePropagation();
      close();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = [...box.querySelectorAll('a[href], button:not([disabled]), input')].filter((item) => item.getClientRects().length);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    } else if (!box.contains(document.activeElement)) {
      event.preventDefault();
      first.focus();
    }
  }, true);
}
