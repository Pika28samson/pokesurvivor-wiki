'use strict';

window.CosmeticGallery = (() => {
  function sprite(variants, name) {
    const stage = document.createElement('div');
    stage.className = 'cosmetic-art';
    const status = document.createElement('span');
    status.className = 'source';
    status.textContent = 'Sprite unavailable';
    stage.append(status);
    if (!variants?.length) return stage;

    const img = document.createElement('img');
    img.alt = name;
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    let index = 0;
    function show(variant) {
      const {w, h, n, r} = variant.frame;
      const scale = Math.min(4, 130 / Math.max(w, h));
      stage.style.setProperty('--frame-width', w * scale + 'px');
      stage.style.setProperty('--frame-height', h * scale + 'px');
      img.style.width = w * n * scale + 'px';
      img.style.height = h * r * scale + 'px';
      img.src = variant.src;
    }
    const frame = document.createElement('span');
    frame.className = 'cosmetic-frame';
    img.addEventListener('load', () => { status.hidden = true; frame.hidden = false; });
    img.addEventListener('error', () => {
      index += 1;
      if (variants[index]) show(variants[index]);
      else {
        frame.hidden = true;
        status.hidden = false;
      }
    });
    status.hidden = true;
    frame.append(img);
    stage.append(frame);
    show(variants[0]);
    return stage;
  }

  function tile(entry, preview) {
    const card = document.createElement('article');
    card.className = 'cosmetic-tile';
    card.id = `${entry.kind.toLowerCase()}-${entry.id}`;
    const heading = document.createElement('h3');
    heading.textContent = entry.name;
    card.append(preview, heading);
    if (entry.unlock) {
      const method = document.createElement('p');
      method.textContent = entry.unlock;
      card.append(method);
    }
    return card;
  }

  return {sprite, tile};
})();
