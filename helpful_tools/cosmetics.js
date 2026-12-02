'use strict';

const adventUnlock = 'Find it in an Advent Calendar box. A legendary box guarantees a Christmas skin.';
const halloweenSkins = window.WikiEvents.costumes.filter(skin => skin.obtainable).map(skin => ({
  ...skin,
  unlock: `Sold for ${skin.price} Halloween Candy during the Halloween event.`,
  previews: [{frame: skin.frame, src: `costume-sprites/${skin.id}/Idle.png`}]
}));
const decemberSkins = window.WikiAdvent.skins.map(skin => ({
  ...skin,
  unlock: skin.advent ? adventUnlock : skin.unlock
}));
const winterTrails = new Set(['gift', 'snow', 'frost']);
const cosmetics = [
  ...[...decemberSkins, ...halloweenSkins]
    .map(skin => ({...skin, kind: 'Skin'})),
  ...window.WikiTrails.map(trail => ({
    ...trail,
    kind: 'Trail',
    keywords: winterTrails.has(trail.id) ? 'Christmas winter holiday' : '',
    unlock: trail.unlock || (trail.price === null ? 'Hit the slots jackpot at the Team Rocket Casino in a solo run.' : '')
  }))
].sort((a, b) => a.name.localeCompare(b.name, 'en'));

const list = document.getElementById('cosmetic-list');
const count = document.getElementById('cosmetic-count');
const form = document.getElementById('cosmetic-filters');
const query = document.getElementById('cosmetic-search');
const kindFilter = document.getElementById('cosmetic-kind');
const sourceFilter = document.getElementById('cosmetic-source');
const groups = [];

for (const kind of ['Skin', 'Trail']) {
  const section = document.createElement('section');
  section.className = 'cosmetic-section';
  section.id = kind.toLowerCase() + 's';
  const heading = document.createElement('h2');
  heading.textContent = kind + 's';
  section.append(heading);
  for (const source of ['Shop', 'Other']) {
    const group = document.createElement('section');
    group.className = 'cosmetic-group';
    const title = document.createElement('h3');
    title.textContent = source === 'Shop' ? 'Kecleon Shop' : 'Other unlocks';
    const grid = document.createElement('div');
    grid.className = 'cosmetic-grid';
    group.append(title, grid);
    section.append(group);
    const rows = cosmetics.filter(entry => entry.kind === kind && Boolean(entry.unlock) === (source === 'Other'))
      .map(entry => {
        const preview = kind === 'Skin'
          ? CosmeticGallery.sprite(entry.previews, entry.name)
          : CosmeticTrails.create(entry);
        const card = CosmeticGallery.tile(entry, preview);
        grid.append(card);
        return {entry, card};
      });
    groups.push({kind, source, group, section, rows});
  }
  list.append(section);
}

function filterCosmetics() {
  const words = window.WikiSearch.normal(query.value).split(' ').filter(Boolean);
  let total = 0;
  for (const group of groups) {
    const match = (!kindFilter.value || kindFilter.value === group.kind) &&
      (!sourceFilter.value || sourceFilter.value === group.source);
    let shown = 0;
    for (const {entry, card} of group.rows) {
      const text = window.WikiSearch.normal([entry.name, entry.unlock, entry.dex, entry.keywords, group.source].join(' '));
      card.hidden = !match || !words.every(word => text.includes(word));
      if (!card.hidden) shown += 1;
    }
    group.group.hidden = shown === 0;
    total += shown;
  }
  for (const section of list.children) section.hidden = !groups.some(group => group.section === section && !group.group.hidden);
  count.textContent = total ? `Showing ${total} of ${cosmetics.length} cosmetics` : 'No cosmetics match these filters.';
}

function revealLinkedCosmetic() {
  const card = document.getElementById(location.hash.slice(1));
  if (!(card instanceof HTMLElement)) return;
  query.value = '';
  kindFilter.value = '';
  sourceFilter.value = '';
  filterCosmetics();
  card.scrollIntoView();
}

form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('input', filterCosmetics);
form.addEventListener('reset', () => requestAnimationFrame(filterCosmetics));
window.addEventListener('hashchange', revealLinkedCosmetic);
const params = new URLSearchParams(location.search);
query.value = params.get('q') || '';
if (['Skin', 'Trail'].includes(params.get('kind'))) kindFilter.value = params.get('kind');
filterCosmetics();
revealLinkedCosmetic();
