// Enhance native details into a stable, accessible feature explorer.
// The original cards and their localized screens work without JavaScript.
(() => {
  'use strict';
  const explorer = document.querySelector('[data-feature-explorer]');
  const list = explorer?.querySelector('[data-feature-tabs]');
  const stage = explorer?.querySelector('[data-feature-stage]');
  const cards = [...(list?.querySelectorAll('details[data-feature-preview]') || [])];
  if (!list || !stage || !cards.length) return;
  const records = cards.map(card => ({
    card,
    icon: card.querySelector('.feature-icon'),
    title: card.querySelector('.feature-title'),
    content: card.querySelector('[data-feature-content]')
  }));
  if (records.some(({icon, title, content}) => !icon || !title || !content)) return;

  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const tabs = [];
  const panels = [];
  const make = (name, className) => {
    const node = document.createElement(name);
    if (className) node.className = className;
    return node;
  };
  const total = String(records.length).padStart(2, '0');
  records.forEach(({card, icon, title, content}, index) => {
    const id = card.dataset.featurePreview;
    const tab = make('button', 'feature-tab');
    tab.type = 'button';
    tab.id = 'feature-tab-' + id;
    tab.dataset.featurePreview = id;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', 'feature-panel-' + id);
    tab.setAttribute('aria-selected', 'false');
    tab.tabIndex = -1;
    const heading = make('h3', 'feature-panel-title');
    heading.textContent = title.textContent;
    heading.dataset.i18n = title.dataset.i18n;
    tab.append(icon, title);
    const panel = make('section', 'feature-panel');
    panel.id = 'feature-panel-' + id;
    panel.dataset.featurePanel = id;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
    panel.hidden = true;
    const header = make('div', 'feature-panel-header');
    const number = make('span', 'feature-panel-index');
    number.textContent = `${String(index + 1).padStart(2, '0')} / ${total}`;
    number.setAttribute('aria-hidden', 'true');
    header.append(number, heading);
    panel.append(header, content);
    // Move the existing image links rather than clone them. This preserves
    // the lightbox, capture-theme switching and localization bindings. Keep
    // the eight feature previews in their own gallery, in selector order.
    for (const link of content.querySelectorAll('a[data-lightbox]')) link.dataset.lightboxGroup = 'features';
    card.closest('article').replaceWith(tab);
    stage.append(panel);
    tabs.push(tab);
    panels.push(panel);
  });
  list.setAttribute('role', 'tablist');
  list.setAttribute('aria-labelledby', 'features-title');
  stage.hidden = false;
  explorer.dataset.featureReady = 'true';
  let selected = -1;
  function select(index, focus = false) {
    if (index !== selected) {
      tabs.forEach((tab, i) => {
        const active = i === index;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        panels[i].hidden = !active;
      });
      selected = index;
    }
    if (focus) tabs[index].focus({preventScroll:true});
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(index));
    tab.addEventListener('pointerenter', event => {
      // Hover must not hide a panel that currently has keyboard focus. A
      // deliberate tab click or keyboard selection remains fully available.
      if (finePointer.matches && ['mouse', 'pen'].includes(event.pointerType) && !panels[selected]?.contains(document.activeElement)) select(index);
    });
    tab.addEventListener('keydown', event => {
      const direction = getComputedStyle(list).direction === 'rtl' ? -1 : 1;
      const columns = 2;
      const next = {
        ArrowRight: index + direction, ArrowLeft: index - direction,
        ArrowDown: index + columns, ArrowUp: index - columns,
        Home: 0, End: tabs.length - 1
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select((next + tabs.length) % tabs.length, true);
    });
  });
  select(0);
})();
