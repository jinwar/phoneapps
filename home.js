(() => {
  const STORAGE_KEY = 'phoneapps-home-layout-v1';
  const apps = document.getElementById('app-list');
  const compact = document.getElementById('compact-view');
  const reorder = document.getElementById('reorder-apps');
  const status = document.getElementById('layout-status');
  let editing = false;
  const items = [...apps.querySelectorAll('.card')].map(card => {
    const item = document.createElement('div');
    item.className = 'app-item';
    item.dataset.app = card.getAttribute('href');
    const name = card.querySelector('h2').textContent;
    const controls = document.createElement('div');
    controls.className = 'reorder-controls';
    controls.hidden = true;
    for (const [direction, text, label] of [[-1, '↑', 'earlier'], [1, '↓', 'later']]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = text;
      button.dataset.direction = direction;
      button.setAttribute('aria-label', `Move ${name} ${label}`);
      button.addEventListener('click', () => move(item, direction));
      controls.append(button);
    }
    item.append(card, controls);
    return item;
  });
  let order = [...items];
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && saved.version === 1) {
      compact.checked = saved.compact === true;
      if (Array.isArray(saved.order)) {
        const byId = new Map(items.map(item => [item.dataset.app, item]));
        const restored = [...new Set(saved.order)].map(id => byId.get(id)).filter(Boolean);
        order = [...restored, ...items.filter(item => !restored.includes(item))];
      }
    }
  } catch { /* Unavailable or malformed preferences leave the default layout usable. */ }

  function render() {
    apps.classList.toggle('compact', compact.checked);
    apps.classList.toggle('reordering', editing);
    for (const [index, item] of order.entries()) {
      const controls = item.querySelector('.reorder-controls');
      controls.hidden = !editing;
      controls.children[0].disabled = index === 0;
      controls.children[1].disabled = index === order.length - 1;
      apps.append(item);
    }
    reorder.setAttribute('aria-pressed', String(editing));
    reorder.textContent = editing ? 'Done' : 'Reorder';
    document.getElementById('reorder-help').hidden = !editing;
  }
  function save(message) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({version: 1, compact: compact.checked, order: order.map(item => item.dataset.app)}));
      status.textContent = message;
    } catch {
      status.textContent = `${message} This browser couldn’t save your layout; it may reset when you leave.`;
    }
  }
  function move(item, direction) {
    const from = order.indexOf(item), to = from + direction;
    if (to < 0 || to >= order.length) return;
    [order[from], order[to]] = [order[to], order[from]];
    render();
    const desired = item.querySelector(`[data-direction="${direction}"]`);
    (desired.disabled ? item.querySelector('button:not(:disabled)') : desired)?.focus();
    save(`${item.querySelector('h2').textContent} moved to position ${to + 1} of ${order.length}.`);
  }
  compact.addEventListener('change', () => {
    render();
    save(compact.checked ? 'Small icons selected.' : 'Large cards selected.');
  });
  reorder.addEventListener('click', () => {
    editing = !editing;
    render();
    if (!editing) save('App order updated.');
  });
  document.getElementById('shuffle-apps').addEventListener('click', () => {
    const previous = [...order];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    // Even the unlikely unchanged shuffle should visibly rearrange the apps.
    if (order.length > 1 && order.every((item, i) => item === previous[i])) order.push(order.shift());
    render();
    save('Apps shuffled. Your new order is ready.');
  });
  render();
  document.getElementById('home-toolbar').hidden = false;
})();
