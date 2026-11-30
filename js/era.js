import { stackPager } from './stack-pager.js';
import { loadData, mediaUrl } from './content.js';

const main = document.querySelector('.era[data-era]');

const element = (tag, className) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  return el;
};

const appendRichText = (parent, text, onLink) => {
  text.split(/(\[[^\]]+\]\([^)]+\)|\*[^*]+\*)/).forEach((part) => {
    if (!part) return;
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    const italic = part.match(/^\*([^*]+)\*$/);
    if (link) {
      parent.append(onLink(link[1], link[2]));
    } else if (italic) {
      const em = element('em');
      em.textContent = italic[1];
      parent.append(em);
    } else {
      parent.append(part);
    }
  });
};

const textElement = (tag, className, text, onLink) => {
  const el = element(tag, className);
  appendRichText(el, text, onLink);
  return el;
};

const renderNav = (list, eras, current, root) => {
  eras.forEach((era) => {
    const item = element('li', 'switcher__item');

    const link = element(era.hasPage ? 'a' : 'span', 'switcher__link');
    link.textContent = era.years;
    if (era.hasPage) link.href = `${root}pages/timeline/${era.slug}.html`;
    if (era.slug === current) link.setAttribute('aria-current', 'page');
    item.append(link);
    list.append(item);
  });
};

if (main) {
  const slug = main.dataset.era || location.pathname.match(/\/timeline\/([\w-]+)\.html$/)?.[1];
  const root = main.dataset.root || '';
  main.querySelector('.era__close')?.setAttribute('href', `${root}pages/timeline.html#era-${slug}`);
  const article = main.querySelector('.era__text');
  const stack = main.querySelector('.era-stack');
  const viewer = main.querySelector('.era-viewer');
  const viewerList = viewer.querySelector('.era-viewer__list');
  const closeButton = viewer.querySelector('.era-viewer__close');

  const imagePath = (src) => mediaUrl(root, `eras/${slug}`, src);

  const detailLink = (media, img) => {
    const a = element('a', 'photo-link');
    a.href = `${root}pages/detail.html?era=${slug}&photo=${media.id}`;
    a.append(img);
    return a;
  };

  let pinned = null;
  let previewing = null;

  const phone = matchMedia('(max-width: 767px)');

  const figureFor = (media, lines) => {
    const figure = element('figure', 'era-viewer__figure');
    const img = element('img', 'era-viewer__image');
    img.src = imagePath(media.poster || media.src);
    img.alt = media.alt;
    figure.append(detailLink(media, img));
    if (lines.length) {
      const caption = element('figcaption', 'era-viewer__caption');
      lines.forEach((line) => {
        const text = element('p');
        text.textContent = line;
        caption.append(text);
      });
      figure.append(caption);
    }
    return figure;
  };

  const captionLines = (media) => [media.description, `Photographer (${media.credit || 'name of photographer'})`].filter(Boolean);

  const showImages = (mediaItems) => {
    viewerList.replaceChildren(...mediaItems.map((media) => {
      const item = element('li');
      item.append(figureFor(media, captionLines(media)));
      return item;
    }));
    viewer.hidden = false;
    viewer.scrollTop = 0;
  };

  const inline = new Map();
  const toggleInline = (button, mediaItems) => {
    const open = inline.get(button);
    if (open) {
      open.remove();
      inline.delete(button);
      button.setAttribute('aria-expanded', 'false');
      return;
    }
    const block = element('div', 'era-event__images');
    block.append(...mediaItems.map((media) => figureFor(media, [media.description].filter(Boolean))));
    button.closest('p').after(block);
    inline.set(button, block);
    button.setAttribute('aria-expanded', 'true');
  };

  const closeViewer = ({ returnFocus = true } = {}) => {
    viewer.hidden = true;
    if (pinned) {
      pinned.setAttribute('aria-expanded', 'false');
      if (returnFocus) pinned.focus();
    }
    pinned = null;
    previewing = null;
  };

  const pin = (button, mediaItems) => {
    if (pinned) pinned.setAttribute('aria-expanded', 'false');
    showImages(mediaItems);
    pinned = button;
    previewing = null;
    button.setAttribute('aria-expanded', 'true');
  };

  const preview = (button, mediaItems) => {
    if (pinned || phone.matches) return;
    previewing = button;
    showImages(mediaItems);
  };

  const endPreview = (button) => {
    if (pinned || previewing !== button) return;
    previewing = null;
    viewer.hidden = true;
  };

  closeButton.addEventListener('click', () => closeViewer());
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !viewer.hidden) closeViewer();
  });

  let stackItems = [];
  let showStack = () => {};
  const showCurrent = () => {
    const line = window.innerHeight / 2;
    const current = stackItems.reduce((last, { entry }, index) => (
      !entry || entry.getBoundingClientRect().top <= line ? index : last), 0);
    showStack(current);
  };

  Promise.all([
    loadData(root, 'data/eras.json'),
    loadData(root, `data/eras/${slug}.json`),
  ]).then(([eras, era]) => {
    const mediaById = Object.fromEntries((era.media || []).map((media) => [media.id, media]));
    const makeLink = (label, target) => {
      const button = element('button', 'era-link');
      button.type = 'button';
      button.textContent = label;
      button.setAttribute('aria-controls', 'era-viewer');
      button.setAttribute('aria-expanded', 'false');
      const items = ((era.links || {})[target] || []).map((id) => mediaById[id]).filter(Boolean);
      button.addEventListener('click', () => {
        if (phone.matches) toggleInline(button, items);
        else if (pinned === button) closeViewer();
        else pin(button, items);
      });
      button.addEventListener('mouseenter', () => preview(button, items));
      button.addEventListener('mouseleave', () => endPreview(button));
      button.addEventListener('focus', () => preview(button, items));
      button.addEventListener('blur', () => endPreview(button));
      return button;
    };

    renderNav(main.querySelector('.switcher__list'), eras, slug, root);
    main.querySelector('.era__nav')?.classList.add('switcher--ready');

    const images = document.querySelector('.era__forward, .page-bar .page-bar__link');
    if (images && (era.media || []).length) {
      images.href = `${root}pages/gallery.html?era=${slug}`;
      images.hidden = false;
    }

    const name = eras.find((entry) => entry.slug === slug)?.title;
    if (name) article.append(textElement('p', 'era__name', name));
    if (era.intro && !era.events.length) article.append(textElement('p', 'era__intro', era.intro, makeLink));
    const events = element('ol', 'era__events');
    const entryByDate = {};
    era.events.forEach((event) => {
      const item = element('li', 'era-event');
      const date = element('h2', 'era-event__date');
      date.textContent = event.date;
      item.append(date);
      event.text.forEach((paragraph, k) => {
        const text = textElement('p', 'era-event__text', paragraph, makeLink);
        text.id = `e${event.date}-${k}`;
        item.append(text);
      });
      events.append(item);
      entryByDate[event.date] = item;
    });
    article.append(events);

    const index = eras.findIndex((item) => item.slug === slug);
    const next = eras.slice(index + 1).find((item) => item.hasPage);
    if (next) {
      const link = element('a', 'era__next');
      link.href = `${root}pages/timeline/${next.slug}.html`;
      link.textContent = `Next era → ${next.years}: ${next.title}`;
      article.append(link);
    }

    article.querySelectorAll('.era__name, .era__intro, .era-event__date, .era-event__text, .era__next')
      .forEach((item, order) => item.style.setProperty('--order', Math.min(order, 12)));

    (era.keyImages || []).forEach(({ media: id, at }) => {
      const media = mediaById[id];
      if (!media) return;
      const item = element('li', 'era-stack__item');
      const shown = figureFor(media, captionLines(media));
      const img = shown.querySelector('img');
      item.append(shown);
      stack.append(item);
      stackItems.push({ item, entry: entryByDate[at] });

      const figure = element('figure', 'era-event__image');
      const copy = img.cloneNode();
      copy.loading = 'lazy';
      figure.append(detailLink(media, copy));
      if (entryByDate[at]) entryByDate[at].append(figure);
      else events.before(figure);
    });
    stackItems = stackItems.slice(0, 5);
    const jumpTo = (index) => {
      const { entry } = stackItems[index];
      const offset = stack.getBoundingClientRect().top;
      window.scrollTo(0, entry ? entry.getBoundingClientRect().top + window.scrollY - offset : 0);
    };
    showStack = stackPager(stack, stackItems.map(({ item }) => item), { onSelect: jumpTo });
    const target = location.hash && document.getElementById(location.hash.slice(1));
    if (target) {
      target.scrollIntoView();
      const images = [...main.querySelectorAll('img')].map((img) => img.decode().catch(() => {}));
      Promise.all(images).then(() => target.scrollIntoView());
    }
    showCurrent();
    window.addEventListener('scroll', showCurrent, { passive: true });
  });
}
