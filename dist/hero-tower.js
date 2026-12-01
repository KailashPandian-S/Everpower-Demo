(() => {
  'use strict';

  const figure = document.getElementById('hero-tower');
  const scene = figure.querySelector('.tower-scene');
  const canvas = scene.querySelector('canvas');
  const context = canvas.getContext('2d');
  if (!context) {
    figure.hidden = true;
    return;
  }

  const toggle = figure.querySelector('.tower-toggle');
  const [expandLabel, assembleLabel] = toggle.children;
  const labels = [...scene.querySelectorAll('li')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const width = 10;
  const depth = 7;
  const floorHeight = 1.65;
  const floorGap = 1.2;
  const entryHold = 2.65;
  const entryEnd = 5.1;
  const outerDistance = 95;
  const innerDistance = 40;
  const hoverCap = 0.65;
  const clamp = value => Math.max(0, Math.min(1, value));
  const smooth = value => {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  };

  // Equipment positions follow the seven furnished levels in the supplied reference.
  const equipment = labels.map((_, level) => {
    const items = [];
    const add = (...box) => items.push(box);
    if (level === 0) {
      for (let i = 0; i < 4; i++) {
        add(.65 + i * 1.1, .7, 0, .9, 1.5, 1.15, '#9faea4');
        add(.8 + i * 1.1, 2.2, .35, .6, .04, .45, '#365159');
      }
      add(6.7, .8, 0, 2, 2, .95, '#79a3ad');
      add(2, 4, 0, 2.2, 1.3, .7, '#b19d67');
      add(6.7, 4.1, 0, 2, 1.3, .68, '#809c9a');
    } else if (level === 1) {
      for (let i = 0; i < 3; i++) {
        const x = .8 + i * 2.8;
        add(x, .65, 0, 1.8, 3.4, .14, '#748982');
        for (let j = 0; j < 2; j++) {
          const y = .8 + j * 1.6;
          add(x + .1, y, .14, 1.6, 1.35, .52, '#b49a73');
          add(x + .1, y, .73, 1.6, 1.35, .52, '#c6ae85');
        }
      }
      add(3.8, 5, 0, 1.4, 1.1, .55, '#c6a14a');
      add(4, 5.2, .55, .85, .65, .65, '#60797b');
      add(5.2, 5.1, 0, .8, .2, .13, '#c0ccc2');
    } else if (level === 2) {
      for (let i = 0; i < 3; i++) {
        const x = .7 + i * 3;
        add(x, .7, 0, 2.2, 1.9, 1.18, '#aebbb1');
        add(x + .24, 2.6, .38, 1.72, .045, .5, '#3a555e');
      }
      add(.8, 4.15, 0, 8.2, 1.3, .45, '#657f7f');
      for (let i = 0; i < 3; i++) add(1.3 + i * 2.65, 4.4, .45, .7, .8, .44, '#c5aa7b');
    } else if (level === 3) {
      const shelfColors = ['#c6aa70', '#8eaba0', '#be947c'];
      for (let j = 0; j < 3; j++) {
        const y = .85 + j * 1.9;
        add(.65, y, 0, 5, .7, .84, '#b8b197');
        for (let i = 0; i < 5; i++) add(.85 + i * .94, y + .1, .84, .62, .43, .2, shelfColors[i % 3]);
      }
      for (let i = 0; i < 2; i++) {
        add(7, 1.4 + i * 2.8, 0, 1.9, .8, .65, '#ac9872');
        add(8.25, 1.55 + i * 2.8, .65, .4, .3, .28, '#3a535b');
      }
    } else if (level === 4) {
      for (let i = 0; i < 3; i++) {
        const x = .45 + i * 3.2;
        add(x, .5, 0, 2.75, 1.8, 1.15, '#b6b5a5');
        add(x + .15, 2.31, .2, 2.45, .045, .82, '#78999c');
      }
      for (let i = 0; i < 2; i++) add(.8 + i * 6.6, 4.5, 0, 1.6, 1.4, .55, '#b4a68a');
    } else if (level === 5) {
      for (let j = 0; j < 2; j++) {
        for (let i = 0; i < 3; i++) {
          const x = .6 + i * 2.15;
          const y = .8 + j * 2.9;
          add(x, y, 0, 1.55, .8, .56, '#baa98e');
          add(x + .4, y + .2, .56, .65, .12, .32, '#38555e');
          add(x + .5, y + .95, 0, .45, .48, .45, '#708887');
        }
      }
      for (let i = 0; i < 2; i++) add(8, .9 + i * 1.6, 0, 1.1, 1.2, 1.18, '#586c72');
    } else {
      for (let i = 0; i < 2; i++) add(.8 + i * 3, .8, 0, 2.3, 2, .63, '#b4c0b6');
      add(7.8, 1, 0, 1.4, 2, .9, '#809da6');
      add(.9, 4.25, 0, 5.5, 1.8, .1, '#52798d');
    }
    return items;
  });

  let introTime = reducedMotion.matches ? entryEnd : 0;
  let expansion = reducedMotion.matches ? 0 : 1;
  let locked = null;
  let pointer = null;
  let bounds;
  let tiltX = 0;
  let tiltY = 0;
  let time = 0;
  let lastFrame = null;
  let frameId = 0;
  let inView = true;

  function cancelFrame() {
    cancelAnimationFrame(frameId);
    frameId = 0;
    lastFrame = null;
  }

  function schedule() {
    if (!frameId && inView && !document.hidden) frameId = requestAnimationFrame(drawFrame);
  }

  function setExpansion(value) {
    introTime = entryEnd;
    locked = value || null;
    if (!locked) pointer = null;
    const fullyExpanded = locked === 1;
    toggle.setAttribute('aria-expanded', String(fullyExpanded));
    expandLabel.hidden = fullyExpanded;
    assembleLabel.hidden = !fullyExpanded;
    schedule();
  }

  function distanceToTower({ x, y }) {
    if (!bounds) return Infinity;
    return Math.hypot(Math.max(bounds.left - x, 0, x - bounds.right), Math.max(bounds.top - y, 0, y - bounds.bottom));
  }

  function scenePoint(event) {
    const rect = scene.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  scene.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || reducedMotion.matches) return;
    pointer = scenePoint(event);
  });
  scene.addEventListener('pointerleave', () => { pointer = null; });
  scene.addEventListener('click', event => {
    const distance = distanceToTower(scenePoint(event));
    const target = distance === 0 ? 1 : distance < innerDistance ? .65 : distance < outerDistance ? .30 : 0;
    setExpansion(target);
  });
  toggle.addEventListener('click', () => setExpansion(locked === 1 ? 0 : 1));
  document.addEventListener('click', event => {
    if (locked && !figure.contains(event.target)) setExpansion(0);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && (locked || pointer)) setExpansion(0);
  });
  document.addEventListener('visibilitychange', () => {
    cancelFrame();
    schedule();
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) introTime = entryEnd;
    pointer = null;
    cancelFrame();
    schedule();
  });
  new MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(scene);
  else window.addEventListener('resize', schedule, { passive: true });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) schedule();
      else {
        pointer = null;
        cancelFrame();
      }
    }).observe(scene);
  }

  const shaded = new Map();
  function shades(hex) {
    if (!shaded.has(hex)) {
      const value = parseInt(hex.slice(1), 16);
      const channels = [value >> 16 & 255, value >> 8 & 255, value & 255];
      shaded.set(hex, [.62, .8, 1.08].map(factor =>
        'rgb(' + channels.map(channel => Math.round(Math.min(255, channel * factor))).join(' ') + ')'));
    }
    return shaded.get(hex);
  }

  function drawFrame(now) {
    frameId = 0;
    if (!inView || document.hidden) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(w * dpr);
    const pixelHeight = Math.round(h * dpr);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, w, h);

    const still = reducedMotion.matches;
    const delta = lastFrame === null ? 0 : Math.min(.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    if (!still) {
      introTime = Math.min(entryEnd, introTime + delta);
      time += delta;
    }
    const distance = pointer ? distanceToTower(pointer) : Infinity;
    const near = distance < outerDistance;
    scene.classList.toggle('is-near', near);
    const hover = still ? 0 : hoverCap * smooth(1 - distance / outerDistance);
    const easing = still ? 1 : 1 - Math.exp(-delta * 4);
    const intro = !still && introTime < entryEnd;
    if (intro) expansion = 1 - smooth((introTime - entryHold) / (entryEnd - entryHold));
    else expansion += ((locked ?? hover) - expansion) * easing;
    tiltX += ((near && !still ? clamp(pointer.x / w) - .5 : 0) - tiltX) * easing;
    tiltY += ((near && !still ? clamp(pointer.y / h) - .5 : 0) - tiltY) * easing;

    const labelRoom = w > 430 ? 106 : w < 340 ? 76 : 88;
    const fullHeight = 6 * (floorHeight + floorGap) + 6.1;
    const scale = Math.max(1, Math.min((w - labelRoom - 12) / 13.4, (h - 40) / fullHeight));
    const centerX = (w - labelRoom + 5) * .5;
    const centerY = h - 20 - 2.9 * scale;
    const labelX = Math.min(w - labelRoom + 5, centerX + 6.4 * scale + 22);
    const angle = .70 + tiltX * .10;
    const pitch = .42 + tiltY * .06;
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    const levels = labels.map((_, level) => level * (floorHeight + expansion * floorGap));
    bounds = {
      left: centerX - 6.4 * scale,
      right: centerX + 6.4 * scale,
      top: centerY - (levels[6] + 3.2) * scale,
      bottom: centerY + 2.9 * scale
    };

    function project(x, y, z = 0) {
      const dx = x - width / 2;
      const dy = y - depth / 2;
      return [centerX + scale * (dx * cos - dy * sin), centerY + scale * ((dx * sin + dy * cos) * pitch - z)];
    }

    function trace(points) {
      context.beginPath();
      points.forEach((point, index) => {
        const [x, y] = project(...point);
        if (index) context.lineTo(x, y);
        else context.moveTo(x, y);
      });
    }

    function polygon(points, fill, edge = '#141b1b55', lineWidth = .65) {
      trace(points);
      context.closePath();
      context.fillStyle = fill;
      context.fill();
      context.strokeStyle = edge;
      context.lineWidth = lineWidth;
      context.stroke();
    }

    function line(points, color, lineWidth = 1) {
      trace(points);
      context.strokeStyle = color;
      context.lineWidth = lineWidth;
      context.stroke();
    }

    function box(x, y, z, length, breadth, height, color) {
      const x2 = x + length;
      const y2 = y + breadth;
      const z2 = z + height;
      const [side, front, top] = shades(color);
      polygon([[x2, y, z], [x2, y2, z], [x2, y2, z2], [x2, y, z2]], side);
      polygon([[x, y2, z], [x2, y2, z], [x2, y2, z2], [x, y2, z2]], front);
      polygon([[x, y, z2], [x2, y, z2], [x2, y2, z2], [x, y2, z2]], top);
    }

    function dot(x, y, radius, color) {
      context.fillStyle = color;
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
    }

    function pulse(points, phase, color, radius) {
      const path = points.map(point => project(...point));
      const lengths = path.slice(1).map(([x, y], i) => Math.hypot(x - path[i][0], y - path[i][1]));
      const distance = lengths.reduce((total, length) => total + length, 0);
      let position = (phase % 1) * distance;
      for (let i = 0; i < lengths.length; i++) {
        const length = lengths[i];
        if (!length) continue;
        if (position <= length) {
          const progress = position / length;
          const [x, y] = path[i];
          const [x2, y2] = path[i + 1];
          dot(x + (x2 - x) * progress, y + (y2 - y) * progress, radius, color);
          return;
        }
        position -= length;
      }
    }

    function glass(z) {
      const top = z + floorHeight - .18;
      context.save();
      context.globalAlpha *= .8;
      polygon([[0, depth, z], [width, depth, z], [width, depth, top], [0, depth, top]], '#80b6cb22', '#adcacc85');
      polygon([[width, 0, z], [width, depth, z], [width, depth, top], [width, 0, top]], '#80b6cb22', '#91b7c28c');
      for (let x = 1; x < width; x += 1.5) line([[x, depth, z], [x, depth, top]], '#b2cfd04d', .6);
      for (let y = 1; y < depth; y += 1.5) line([[width, y, z], [width, y, top]], '#b2cfd04d', .6);
      line([[0, depth, top], [width, depth, top], [width, 0, top]], '#e0c77e77');
      context.restore();
    }

    function roof(z) {
      for (let i = 0; i < 2; i++) {
        context.save();
        context.translate(...project(1.95 + i * 3, 1.8, z + .65));
        context.scale(1, .48);
        dot(0, 0, scale * .78, '#30484d');
        context.strokeStyle = '#c0cec6';
        context.lineWidth = .75;
        context.stroke();
        context.rotate((still ? 0 : time * 2.1) + i * .7);
        context.fillStyle = '#93a9a6';
        for (let blade = 0; blade < 5; blade++) {
          context.rotate(Math.PI * 2 / 5);
          context.beginPath();
          context.moveTo(0, -1);
          context.quadraticCurveTo(scale * .45, -scale * .34, scale * .65, -scale * .06);
          context.quadraticCurveTo(scale * .32, scale * .22, 0, 1);
          context.fill();
        }
        dot(0, 0, scale * .13, '#d1d7ca');
        context.restore();
      }
      for (let i = 1; i < 6; i++) line([[.9 + i * .91, 4.25, z + .12], [.9 + i * .91, 6.05, z + .12]], '#9ab5c0', .65);
    }

    polygon([[-.55, -.55, -.3], [width + .55, -.55, -.3], [width + .55, depth + .55, -.3], [-.55, depth + .55, -.3]], '#283433', '#80948988');
    let riserTop = 0;

    levels.forEach((height, index) => {
      const reveal = intro ? smooth((introTime - .08 - index * .26) / .72) : 1;
      if (reveal <= 0) return;
      if (reveal > .9) riserTop = height;
      const z = height + (1 - reveal) * .65;
      context.globalAlpha = reveal;

      box(0, 0, z - .18, width, depth, .18, '#85958d');
      polygon([[0, 0, z + .01], [width, 0, z + .01], [width, depth, z + .01], [0, depth, z + .01]], '#929d91', '#b4c5bc55');
      const electrical = [[9.3, 6.8, z + .04], [.6, 6.8, z + .04], [.6, .6, z + .04], [8.2, .6, z + .04]];
      const plumbing = [[8.95, 7.02, z + .07], [8.95, 6.45, z + .07], [7.8, 6.45, z + .07], [7.8, 3.65, z + .07], [6.8, 3.65, z + .07]];
      line(electrical, '#ffd447a1', 1.25);
      line(plumbing, '#7fd0e3b5', 1.4);
      if (!still) {
        pulse(electrical, time * .19 + index * .12, '#ffe598', 1.7);
        pulse(plumbing, time * .28 + index * .17, '#97e4f5', 1.6);
      }

      const sortDepth = ([x, y, , length, breadth]) => (x + length / 2) * sin + (y + breadth / 2) * cos;
      equipment[index].sort((first, second) => sortDepth(first) - sortDepth(second) || first[2] - second[2]);
      equipment[index].forEach(([x, y, elevation, length, breadth, tall, color]) =>
        box(x, y, z + elevation, length, breadth, tall, color));

      if (index === 0) {
        for (let i = 0; i < 4; i++) dot(...project(1 + i * 1.1, 2.25, z + .9), 1.4, '#ffd767');
      } else if (index === 1) {
        for (let i = 0; i < 3; i++) {
          for (const x of [.8 + i * 2.8, 2.6 + i * 2.8]) {
            for (const y of [.65, 4.05]) line([[x, y, z], [x, y, z + 1.35]], '#bacbc2');
          }
        }
      } else if (index === 2) {
        for (let i = 0; i < 3; i++) dot(...project(2.45 + i * 3, 2.65, z + .9), 1.4, '#a0e2b4f2');
      } else if (index === 4) {
        for (let i = 0; i < 3; i++) {
          const x = .45 + i * 3.2;
          line([[x + .2, 2.34, z + 1], [x + 2.55, 2.34, z + 1]], '#ffe0a1', 1.6);
        }
        line([[3.9, 3, z + .05], [5.9, 5.6, z + 1.1]], '#718e96', 4);
        for (let i = 0; i < 10; i++) {
          const progress = i / 10;
          const y = 3 + 2.6 * progress;
          const height = z + .05 + progress * 1.05;
          line([[3.65 + 2 * progress, y, height], [4.15 + 2 * progress, y, height]], '#c1d0c7', 1.2);
        }
      } else if (index === 5) {
        for (let i = 0; i < 2; i++) {
          for (let j = 0; j < 4; j++) dot(...project(8.25, 2.13 + i * 1.6, z + .25 + j * .2), 1, '#97d1afeb');
        }
      }

      if (index === 6) roof(z);
      else {
        const top = z + floorHeight - .18;
        for (const x of [.05, width - .16]) {
          for (const y of [.05, depth - .16]) box(x, y, z, .11, .11, floorHeight - .18, '#a6b8b0');
        }
        for (const y of [1.05, 5.65]) {
          const fixture = [[.6, y, top - .07], [9.4, y, top - .07]];
          line(fixture, '#778780', 1.8);
          context.shadowColor = '#ffd447';
          context.shadowBlur = 5;
          line(fixture, '#ffe2a0ed', 1.35);
          context.shadowBlur = 0;
        }
        glass(z);
      }

      if (expansion > .35) {
        context.globalAlpha = reveal * smooth((expansion - .35) / .45);
        const [x, y] = project(width, 0, z + .4);
        context.beginPath();
        context.moveTo(Math.max(x + 3, labelX - 19), y);
        context.lineTo(labelX - 6, y);
        context.strokeStyle = '#d9bd7680';
        context.lineWidth = .7;
        context.stroke();
        context.fillStyle = '#d9bd76';
        context.font = '700 9.5px Inter, Arial, sans-serif';
        context.fillText(index === 0 ? 'B1' : index === 6 ? 'RF' : '0' + index, labelX, y - 5);
        context.fillStyle = '#d5dcd3';
        context.font = '11px Inter, Arial, sans-serif';
        context.fillText(labels[index].textContent, labelX, y + 9, w - labelX - 3);
      }
      context.globalAlpha = 1;
    });

    if (riserTop > 0) {
      const electrical = [[9.3, 6.8, .1], [9.3, 6.8, riserTop + .2]];
      const plumbing = [[8.95, 7.02, riserTop + .2], [8.95, 7.02, .1]];
      line(electrical, '#ebc15bba', 1.55);
      line(plumbing, '#73bbd0c2', 1.5);
      if (!still) {
        context.shadowColor = '#ffd447';
        context.shadowBlur = 6;
        for (let i = 0; i < 3; i++) pulse(electrical, time * .15 + i / 3, '#ffe8a6', 1.9);
        context.shadowBlur = 0;
        for (let i = 0; i < 4; i++) pulse(plumbing, time * .12 + i / 4, '#a0e8f6', 1.65);
      }
    }

    if (!still) schedule();
  }

  schedule();
})();

