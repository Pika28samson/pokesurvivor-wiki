'use strict';

const adventStatus = document.getElementById('advent-status');
const adventBoxes = [...document.querySelectorAll('.advent-grid li')];
const adventDate = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Madrid', year: 'numeric', month: 'numeric', day: 'numeric'
});

function updateAdventDay() {
  const parts = Object.fromEntries(adventDate.formatToParts(new Date()).map(({type, value}) => [type, Number(value)]));
  const duringEvent = parts.year === 2026 && parts.month === 12 && parts.day <= adventBoxes.length;
  adventBoxes.forEach((box, index) => {
    if (duringEvent && index === parts.day - 1) box.setAttribute('aria-current', 'date');
    else box.removeAttribute('aria-current');
  });
  const message = duringEvent
    ? `Today · ${parts.day} December · ${adventBoxes[parts.day - 1].dataset.rarity} box`
    : parts.year < 2026 || (parts.year === 2026 && parts.month < 12) ? 'Upcoming' : 'Event ended';
  if (adventStatus.textContent !== message) adventStatus.textContent = message;
}

updateAdventDay();
setInterval(updateAdventDay, 15000);
document.addEventListener('visibilitychange', updateAdventDay);

const {odds, upgrade, skins} = window.WikiAdvent;
const rarityNames = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
const formatReward = new Intl.NumberFormat('en-GB');
for (const {rarity, rewards, skin} of odds) {
  const row = document.createElement('tr');
  const title = document.createElement('th');
  title.scope = 'row';
  title.textContent = rarityNames[rarity - 1];
  row.append(title);
  const byKind = new Map(rewards.map(([kind, amount, chance]) => [kind, {amount, chance}]));
  const mon = byKind.get('shiny') || byKind.get('mon');
  const values = ['c', 't1', 't10'].map(kind => {
    const reward = byKind.get(kind);
    return reward ? `${formatReward.format(reward.amount)} (${reward.chance}%)` : '—';
  });
  values.push(mon ? `${mon.chance}%${byKind.has('shiny') ? ' shiny' : ''}` : '—',
    byKind.has('marco') ? byKind.get('marco').chance + '%' : '—', skin + '%');
  for (const value of values) {
    const cell = document.createElement('td');
    cell.textContent = value;
    row.append(cell);
  }
  document.getElementById('advent-odds').append(row);
}
document.getElementById('advent-upgrade').textContent =
  `In the preview, a box has an ${upgrade[0]}% chance to stay at its starting rarity, a ${upgrade[1]}% chance to rise one tier and a ${upgrade[2]}% chance to rise two tiers, capped at Legendary.`;

for (const skin of skins.filter(entry => entry.advent || entry.menu)) {
  const tile = CosmeticGallery.tile({...skin, kind:'Skin'}, CosmeticGallery.sprite(skin.previews, skin.name));
  document.getElementById(skin.menu ? 'advent-menu-skin' : 'advent-skin-gallery').append(tile);
}
