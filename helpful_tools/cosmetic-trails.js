'use strict';

window.CosmeticTrails = (() => {
  const {demoTrail, trails, walk, east} = window.WikiTrailPreview;
  const catalogue = new Map(trails.map(trail => [trail.id, trail]));
  const sprite = new Image();
  sprite.src = '../assets/pokemon/25/Walk.png';
  const active = new Map();
  const previews = new WeakMap();
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const width = 160;
  const height = 96;
  const ground = 68;
  const speed = 49;
  let scheduled = 0;
  let previous = 0;

  function draw(preview, dt, time) {
    const {canvas, ctx, actor, trail} = preview;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    demoTrail(ctx, actor, trail, width - 28, ground, speed, time, dt);
    if (!sprite.complete || !sprite.naturalWidth) return;
    const frame = Math.floor(time * 9) % walk.n;
    ctx.drawImage(sprite, frame * walk.w, east * walk.h, walk.w, walk.h,
      Math.round(actor.x - walk.ax), Math.round(ground - walk.ay), walk.w, walk.h);
  }

  function animate(now) {
    scheduled = 0;
    const dt = previous ? Math.min(.05, (now - previous) / 1000) : 1 / 60;
    previous = now;
    if (!active.size || document.hidden || reduceMotion.matches) return;
    for (const preview of active.values()) draw(preview, dt, now / 1000);
    scheduled = requestAnimationFrame(animate);
  }

  function start() {
    if (scheduled || !active.size || document.hidden || reduceMotion.matches) return;
    previous = 0;
    scheduled = requestAnimationFrame(animate);
  }

  function still(preview) {
    preview.actor.x = 18;
    preview.actor._trail = [];
    preview.actor._trailAt = null;
    for (let step = 0; step < 45; step += 1) draw(preview, 1 / 30, step / 30);
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const preview = previews.get(entry.target);
      if (entry.isIntersecting) {
        active.set(entry.target, preview);
        if (reduceMotion.matches) still(preview);
      } else active.delete(entry.target);
    }
    start();
  });

  reduceMotion.addEventListener('change', () => {
    if (reduceMotion.matches) for (const preview of active.values()) still(preview);
    else start();
  });
  document.addEventListener('visibilitychange', start);
  sprite.addEventListener('load', () => {
    if (reduceMotion.matches) for (const preview of active.values()) still(preview);
  });

  function create(entry) {
    const trail = catalogue.get(entry.id);
    if (!trail) {
      const source = document.createElement('p');
      source.className = 'source';
      source.textContent = 'Trail preview unavailable';
      return source;
    }
    const canvas = document.createElement('canvas');
    canvas.className = 'trail-stage';
    canvas.width = width;
    canvas.height = height;
    canvas.setAttribute('aria-label', `${entry.name} moving behind Pikachu`);
    canvas.setAttribute('role', 'img');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      previews.set(canvas, {canvas, ctx, trail, actor: {x: 18, bodyH: 26}});
      observer.observe(canvas);
    }
    return canvas;
  }

  return {create};
})();
