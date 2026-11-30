import { loadData, mediaUrl } from './content.js';

const element = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
};

const renderFilters = (list, fields, { root, filterable, active }) => {
  const items = filterable ? [{ slug: '', label: 'All' }, ...fields] : fields;
  items.forEach((field) => {
    const item = element('li');

    const link = element('a', filterable ? 'project-filters__link switcher__link' : 'project-filters__link', field.label);
    link.href = filterable
      ? (field.slug ? `?field=${field.slug}` : '?')
      : `${root}pages/works.html?field=${field.slug}`;
    if (filterable && field.slug === active) link.setAttribute('aria-current', 'page');
    item.append(link);
    list.append(item);
  });
};

const yearsOf = (text) => {
  const [start, end = start] = text.split('–');
  return [Number(start), Number(end.length < 4 ? start.slice(0, 4 - end.length) + end : end)];
};

const renderFieldRows = (list, fields, projects, root) => {
  fields.forEach((field) => {
    const inField = projects.filter((project) => project.fields.includes(field.slug));
    const allYears = inField.flatMap((project) => yearsOf(project.years));
    const first = Math.min(...allYears);
    const last = Math.max(...allYears);
    const names = inField.slice(0, 3).map((project) => `/${project.title}`);
    if (inField.length > 3) names.push('…');

    const link = element('a', 'filter-list__link hover-area');
    link.href = `${root}pages/works.html?field=${field.slug}`;

    const withImage = inField.find((project) => project.image);
    const icon = element(withImage ? 'img' : 'span', 'filter-list__icon');
    if (withImage) {
      icon.src = mediaUrl(root, 'works', withImage.image);
      icon.alt = '';
    }
    const info = element('p', 'filter-list__info');
    names.forEach((name, index) => info.append(...(index ? [element('br'), name] : [name])));
    const years = element('p', 'filter-list__years', !inField.length ? '' : first === last ? `${first}` : `${first}–${last}`);
    const text = element('div', 'filter-list__text');
    text.append(info, years);
    link.append(icon, element('span', 'filter-list__word', field.label.replaceAll('/', '/\u200B')), text);
    const item = element('li');
    item.append(link);
    list.append(item);
  });
};

const renderRow = (project, fieldLabels, root) => {
  const item = element('li', 'project-list__item');
  item.id = project.slug;
  const row = element(project.restricted ? 'div' : 'a', project.restricted ? 'project-row' : 'project-row hover-area');
  if (!project.restricted) row.href = `${root}pages/works/${project.slug}.html`;

  const image = project.image ? element('img', 'project-row__image') : element('span', 'project-row__image');
  if (project.image) {
    image.src = mediaUrl(root, 'works', project.image);
    image.alt = '';
    image.loading = 'lazy';
  }

  const content = element('div', 'project-row__content');
  const text = element('div', 'project-row__text');
  text.append(
    element('h3', 'project-row__title', project.title),
    element('p', 'project-row__field', project.fields.map((slug) => fieldLabels[slug]).join(', ')),
  );
  content.append(text, element('p', 'project-row__years', project.years));

  row.append(image, content);
  item.append(row);
  return item;
};

const MAX_ROWS = 7;
const fitRows = (list) => {
  const rows = [...list.children];
  rows.forEach((row) => { row.hidden = false; });
  const bottom = list.getBoundingClientRect().bottom;
  rows.forEach((row, index) => {
    if (index >= MAX_ROWS || row.getBoundingClientRect().bottom > bottom + 1) row.hidden = true;
  });
};

document.querySelectorAll('.project-block').forEach((block) => {
  const root = block.dataset.root || '';
  const filterable = 'filterable' in block.dataset;
  const fit = 'fit' in block.dataset;
  const active = new URLSearchParams(location.search).get('field') || '';
  const filterList = block.querySelector('.project-filters__list');
  const fieldList = block.querySelector('.filter-list');
  const list = block.querySelector('.project-list');

  loadData(root, 'data/works.json')
    .then(({ fields, projects }) => {
      const fieldLabels = Object.fromEntries(fields.map((field) => [field.slug, field.label]));
      if (filterList) {
        renderFilters(filterList, fields, { root, filterable, active });
        filterList.closest('.switcher')?.classList.add('switcher--ready');
      }
      if (fieldList) renderFieldRows(fieldList, fields, projects, root);
      if (list) projects
        .filter((project) => !filterable || !active || project.fields.includes(active))
        .forEach((project) => list.append(renderRow(project, fieldLabels, root)));

      if (list && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
      if (fit) {
        fitRows(list);
        new ResizeObserver(() => fitRows(list)).observe(list);
      }
    });
});
