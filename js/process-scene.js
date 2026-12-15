(() => {
  'use strict';

  const component = document.querySelector('#process-animation');
  const canvas = component.querySelector('canvas');
  const c = canvas.getContext('2d');
  if (!c) return;
  const rail = component.querySelector('.rail');
  const buttons = [...rail.querySelectorAll('.step')];
  const labels = [...component.querySelectorAll('[data-step-label]')];
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const entryTimes = [1650, 2900, 4150, 5400];
  const PI = Math.PI;
  const TAU = PI * 2;
  const rest = .55;
  const buildingScale = 2.393088705;
  const hologramScale = .9;
  const sceneWidth = 800;
  const sceneHeight = 380;
  let sceneScale = 1;
  let yaw = rest;
  let active = 0;
  let shown = 0;
  let rotation = null;
  let started = false;
  let timers = [];
  let frame = 0;
  let inView = !('IntersectionObserver' in window);
  let clock = 0;
  let queue = [];
  let lift = 0;

  // Drawing geometry and overlays from the approved End-to-End reference.
  const route = [[-51, 75, -20], [-35, 75, -20], [-35, 75, -25], [12, 75, -25], [12, 75, -15], [46, 75, -15], [46, 75, 22]];
  function project(v) {
    const [x, y, z] = v,
      cs = Math.cos(yaw),
      sn = Math.sin(yaw);
    const d = -x * sn + z * cs;
    return {
      x: 400 + buildingScale * (x * cs + z * sn),
      y: 260 + lift - buildingScale * (y * .94 + d * .39),
      d
    };
  }
  function poly(vs, fill, stroke = '#8297a0', w = .65) {
    const p = vs.map(project);
    queue.push({
      p,
      fill,
      stroke,
      w,
      d: p.reduce((s, a) => s + a.d, 0) / p.length,
      closed: true
    });
  }
  function line(a, b, stroke, w = 1) {
    const p = [project(a), project(b)];
    queue.push({
      p,
      fill: null,
      stroke,
      w,
      d: (p[0].d + p[1].d) / 2 - .025,
      closed: false
    });
  }
  function path(vs, col, w) {
    for (let i = 1; i < vs.length; i++) line(vs[i - 1], vs[i], col, w);
  }
  function box(x, y, z, w, h, d, colors, edge = '#8e9fa5') {
    const a = [x, y, z],
      b = [x + w, y, z],
      cc = [x + w, y + h, z],
      dd = [x, y + h, z],
      e = [x, y, z + d],
      f = [x + w, y, z + d],
      g = [x + w, y + h, z + d],
      hh = [x, y + h, z + d];
    const faces = [[a, b, cc, dd], [b, f, g, cc], [f, e, hh, g], [e, a, dd, hh], [dd, cc, g, hh], [a, e, f, b]];
    faces.forEach((face, i) => poly(face, Array.isArray(colors) ? colors[i % colors.length] : colors, edge, .65));
  }
  function wirebox(x, y, z, w, h, d, col = '#7cb7c9') {
    const p = [[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z], [x, y, z + d], [x + w, y, z + d], [x + w, y + h, z + d], [x, y + h, z + d]];
    [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(([a, b]) => line(p[a], p[b], col, .8));
  }
  function flush() {
    queue.sort((a, b) => b.d - a.d);
    for (const o of queue) {
      c.beginPath();
      o.p.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y));
      if (o.closed) c.closePath();
      if (o.fill) {
        c.fillStyle = o.fill;
        c.fill();
      }
      if (o.stroke) {
        c.strokeStyle = o.stroke;
        c.lineWidth = o.w;
        c.lineJoin = 'round';
        c.lineCap = 'round';
        c.stroke();
      }
    }
    queue = [];
  }
  function ellipse(x, y, rx, ry, stroke, w = 1, fill = null, dash = []) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, TAU);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = w;
      c.setLineDash(dash);
      c.stroke();
      c.setLineDash([]);
    }
  }
  function trace(points, stroke, w = 1) {
    c.beginPath();
    points.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
    c.strokeStyle = stroke;
    c.lineWidth = w;
    c.stroke();
  }
  function labelSize(size) {
    return Math.min(30, Math.max(size, 11 / sceneScale));
  }
  function text(value, x, y, { color = '#e1ecef', size = 15, align = 'left', maxWidth = 200, wrap = true, bottom = false } = {}) {
    const fontSize = labelSize(size) * .9;
    const lineHeight = fontSize * 1.17;
    c.save();
    c.fillStyle = color;
    c.font = `400 ${fontSize}px Arial, "Nirmala UI", sans-serif`;
    c.textAlign = align;
    c.textBaseline = 'top';

    const lines = [];
    let line = '';
    for (const word of value.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (wrap && line && c.measureText(next).width > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    lines.push(line);
    const height = lines.length * lineHeight;
    const top = bottom ? y - height : y;
    lines.forEach((row, index) => c.fillText(row, x, top + index * lineHeight, maxWidth));
    c.restore();
    return height;
  }
  function panel(x, y, w, h, title) {
    c.fillStyle = '#152229f5';
    c.strokeStyle = '#8cabb4';
    c.lineWidth = 1.2;
    c.fillRect(x, y, w, h);
    c.strokeRect(x, y, w, h);
    const titleHeight = text(title, x + 12, y + 10, { color: '#ffe0a0', size: 16, maxWidth: w - 24 });
    const divider = y + titleHeight + 15;
    trace([[x + 10, divider], [x + w - 10, divider]], '#607985', 1);
    return divider + 8;
  }
  // Additional lighting layer, behind the original building.
  function expandedField() {
    c.save();
    const glow = c.createRadialGradient(400, 300, 20, 400, 300, 265);
    glow.addColorStop(0, 'rgba(255,207,93,.09)');
    glow.addColorStop(.5, 'rgba(255,207,93,.045)');
    glow.addColorStop(1, 'rgba(255,207,93,0)');
    c.fillStyle = glow;
    c.fillRect(100, 0, 600, 380);
    for (let i = 0; i < 19; i++) {
      const f = (i - 9) / 9,
        x = 400 + f * 265 + Math.sin(clock * .0006 + i) * 6;
      const y = 12 + i % 3 * 22;
      const ray = c.createLinearGradient(0, 346, 0, y);
      ray.addColorStop(0, 'rgba(255,222,143,.15)');
      ray.addColorStop(.35, 'rgba(255,210,112,.07)');
      ray.addColorStop(.75, 'rgba(255,210,112,.018)');
      ray.addColorStop(1, 'rgba(255,210,112,0)');
      c.beginPath();
      c.moveTo(400 + f * 18 - 2, 346);
      c.lineTo(x - 5, y);
      c.lineTo(x + 5, y);
      c.lineTo(400 + f * 18 + 2, 346);
      c.closePath();
      c.fillStyle = ray;
      c.fill();
    }
    for (let i = 0; i < 78; i++) {
      const t = (i * .61803398875 + clock * (.00006 + i % 5 * .000014)) % 1;
      const a = i * 2.399963 + clock * .00013;
      const r = (18 + t * 270) * (.56 + i % 11 / 24);
      const x = 400 + Math.cos(a) * r,
        y = 345 - t * 330 + Math.sin(a) * 6;
      const alpha = Math.sin(t * PI) * (.18 + i % 6 * .08);
      const size = .35 + i % 5 * .2;
      c.shadowColor = '#ffd477';
      c.shadowBlur = i % 7 === 0 ? 7 : 2;
      ellipse(x, y, size, size, null, 1, `rgba(255,222,144,${alpha})`);
    }
    c.restore();
  }
  // Original V4 projection platform.
  function projector() {
    let g = c.createRadialGradient(400, 346, 4, 400, 346, 132);
    g.addColorStop(0, 'rgba(255,213,102,.22)');
    g.addColorStop(1, 'rgba(255,213,102,0)');
    ellipse(400, 346, 132, 30, null, 1, g);
    let b = c.createLinearGradient(0, 346, 0, 190);
    b.addColorStop(0, 'rgba(255,212,71,.25)');
    b.addColorStop(.5, 'rgba(255,212,71,.06)');
    b.addColorStop(1, 'rgba(255,212,71,0)');
    c.beginPath();
    c.moveTo(400, 346);
    c.lineTo(244, 190);
    c.lineTo(556, 190);
    c.closePath();
    c.fillStyle = b;
    c.fill();
    [[260, 260], [540, 260], [330, 277], [470, 277]].forEach(([x, y], i) => trace([[400, 346], [x, y]], i < 2 ? '#dac17a55' : '#dac17a25', .8));
    for (let i = 0; i < 17; i++) {
      const t = (clock * .00025 + i * .19) % 1,
        x = 400 + Math.sin(i * 7.2) * (8 + t * 110),
        y = 343 - t * 96;
      ellipse(x, y, .8 + i % 3 * .3, .8 + i % 3 * .3, null, 1, `rgba(255,225,149,${Math.sin(t * PI) * .6})`);
    }
    ellipse(400, 346, 100, 22, '#776849', .7);
    ellipse(400, 346, 89, 19, '#bba369', 1, null, [8, 7]);
    ellipse(400, 346, 72, 15, '#ebd091', .85);
    ellipse(400, 346, 52, 10, '#b59b59', .7, '#cbaa5510');
    trace([[378, 345], [400, 333], [422, 345], [400, 357], [378, 345]], '#d9bd79', .8);
    c.shadowColor = '#ffd447';
    c.shadowBlur = 14;
    ellipse(400, 346, 16, 3, null, 1, '#ffe4a0');
    c.shadowBlur = 0;
    trace([[290, 346], [275, 346]], '#9d8756', .8);
    trace([[510, 346], [525, 346]], '#9d8756', .8);
  }
  const concrete = ['#aba79d', '#827d74', '#938d82', '#77746d', '#d2cbbc', '#68635b'];
  const floor = [concrete[0], concrete[1], concrete[2], concrete[3], '#93826d', concrete[5]];
  const metal = ['#a2afb9', '#657786', '#82929e', '#6f808d', '#d6e0e5', '#515f69'];
  const walnut = ['#9b623d', '#744a31', '#875738', '#663f2b', '#bd8a5d', '#5b3c28'];
  const upholstery = ['#4e9c88', '#346f62', '#408a77', '#2f6f61', '#81bca9', '#244b44'];
  function cylinder(x, y, z, r, h, col) {
    const n = 18;
    let top = [];
    for (let i = 0; i < n; i++) {
      const a = i * TAU / n,
        b = (i + 1) * TAU / n;
      const p = [x + r * Math.cos(a), y, z + r * Math.sin(a)],
        q = [x + r * Math.cos(b), y, z + r * Math.sin(b)];
      const pp = [p[0], y + h, p[2]],
        qq = [q[0], y + h, q[2]];
      poly([p, q, qq, pp], col, '#a1b1bb', .45);
      top.push(pp);
    }
    poly(top, '#c6d1d7', '#e1e7eb', .65);
  }
  function furniture(level) {
    box(-37, level + 9, -7, 35, 2, 20, walnut, '#d0a27d');
    for (let x of [-35, -5]) for (let z of [-5, 10]) box(x, level, z, 1.4, 9, 1.4, '#4d3528', '#835d46');
    for (let [x, z] of [[-29, -18], [-11, -18], [-29, 18], [-11, 18]]) {
      box(x, level + 5, z, 8, 1.5, 7, upholstery, '#91bfad');
      box(x, level + 6, z + (z < 0 ? 0 : 5.5), 8, 8, 1.5, upholstery, '#91bfad');
      for (let dx of [1, 6]) for (let dz of [1, 5]) box(x + dx, level, z + dz, .8, 5, .8, '#303637', '#505b59');
    }
    box(15, level + 8, 12, 27, 1.5, 13, walnut, '#d0a27d');
    for (let x of [17, 39]) for (let z of [14, 22]) box(x, level, z, 1.2, 8, 1.2, '#4d3528', '#835d46');
    box(22, level + 12, 19, 13, 8, 1.2, '#28343e', '#8e9ba3');
    box(27, level + 9, 19, 1.5, 3, 1.5, '#343b40', '#748087');
    box(24, level + 9, 17, 8, .6, 5, '#444d53', '#748087');
  }
  function shell(s) {
    const wire = s === 0,
      ghost = s === 1 || s === 4;
    if (wire) {
      wirebox(-61, -3, -33, 122, 3, 66);
      for (const y of [0, 42, 84]) wirebox(-58, y, -30, 116, 2, 60);
      wirebox(-58, 0, -30, 116, 84, 60);
      for (const x of [-58, -20, 20, 58]) line([x, 0, 30], [x, 84, 30], '#709bab', .8);
      for (const z of [-30, -10, 10, 30]) line([58, 0, z], [58, 84, z], '#709bab', .8);
      for (let x = -50; x <= 50; x += 10) line([x, 0, -30], [x, 0, 30], '#709bab44', .55);
      for (let z = -30; z <= 30; z += 10) line([-58, 0, z], [58, 0, z], '#709bab44', .55);
      wirebox(-13, 86, -3, 32, 9, 21);
      wirebox(-39, 86, 5, 16, 11, 16);
      wirebox(-10, 66, -8, 28, 11, 27, '#779fae');
    } else {
      box(-61, -3, -33, 122, 3, 66, concrete, '#c5beaf');
      for (const y of [0, 42, 84]) box(-58, y, -30, 116, 2, 60, y === 84 ? concrete : floor, '#c5beaf');
      for (const x of [-58, 55]) for (const z of [-30, 27]) box(x, 2, z, 3, 82, 3, concrete, '#c5beaf');
      poly([[-55, 2, 30], [55, 2, 30], [55, 84, 30], [-55, 84, 30]], ghost ? '#a69a842e' : '#746a5e', '#b7ad9c');
      poly([[-58, 2, -27], [-58, 2, 27], [-58, 84, 27], [-58, 84, -27]], ghost ? '#b9aa9122' : '#857d6f', '#b7ad9c');
      for (let y of [7, 49]) {
        for (let x of [-47, -9, 29]) {
          poly([[x, y, 29.7], [x + 29, y, 29.7], [x + 29, y + 28, 29.7], [x, y + 28, 29.7]], '#68adca65', '#a0cbdc', .65);
          line([x + 14.5, y, 29.5], [x + 14.5, y + 28, 29.5], '#a0cbdc', .7);
        }
      }
      for (let y of [3, 45]) for (let z of [-27, -9, 9]) {
        poly([[58, y, z], [58, y, z + 18], [58, y + 37, z + 18], [58, y + 37, z]], '#5aa9cc30', '#8ab8ce', .6);
      }
      furniture(2);
      furniture(44);
      box(-13, 86, -3, 32, 9, 21, metal);
      cylinder(-39, 86, 13, 8, 11, '#7c8995');
      cylinder(3, 95, 7, 7, .5, '#414b53');
      const a = clock * .006;
      for (let i = 0; i < 4; i++) {
        const q = a + i * PI / 2;
        poly([[3, 95.7, 7], [3 + 6 * Math.cos(q), 95.7, 7 + 6 * Math.sin(q)], [3 + 6 * Math.cos(q + .6), 95.7, 7 + 6 * Math.sin(q + .6)], [3 + 2 * Math.cos(q + 1.2), 95.7, 7 + 2 * Math.sin(q + 1.2)]], '#939da7', null);
      }
      box(-10, 66, -8, 28, 11, 27, metal);
      for (let z = -2; z < 19; z += 6) {
        line([-10, 66, z], [-10, 77, z], '#bacbd0', .8);
        line([-10, 77, z], [18, 77, z], '#bacbd0', .8);
      }
    }
    if (s >= 2) {
      path(route, '#40434a', 9);
      path(route, '#b8c0c8', 6.5);
      for (let i = 1; i < route.length; i++) {
        const a = route[i - 1],
          b = route[i],
          len = Math.hypot(b[0] - a[0], b[2] - a[2]),
          count = Math.max(1, Math.floor(len / 4));
        for (let j = 0; j <= count; j++) {
          const f = j / count,
            x = a[0] + (b[0] - a[0]) * f,
            z = a[2] + (b[2] - a[2]) * f;
          if (Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2])) line([x, 75, z - 1.5], [x, 75, z + 1.5], '#d0d9d8', 1);else line([x - 1.5, 75, z], [x + 1.5, 75, z], '#d0d9d8', 1);
        }
      }
      for (let i = 0; i < route.length; i++) {
        const [x, y, z] = route[i];
        line([x - 1.8, y, z], [x - 1.8, 84, z], '#a9c0c7', .9);
        line([x + 1.8, y, z], [x + 1.8, 84, z], '#a9c0c7', .9);
      }
    }
    path(route, '#eac66b', s < 2 ? 2.5 : 1.6);
    if (s === 3) {
      path([route[0], [-51, 60, -20], [-23, 60, -20], [-23, 40, -20]], '#e7be5d', 1.9);
      box(-36, 39, -23, 29, 1.2, 5, '#fff1c5', '#fff3d1');
    }
    if (s === 4) {
      poly([[-54, 65, -28], [54, 65, -28], [54, 65, 27], [-54, 65, 27]], '#a4cbd51a', '#a1bdc6', .6);
      for (let x = -50; x <= 50; x += 12) line([x, 65, -28], [x, 65, 27], '#97b8c144', .65);
      poly([[21, 65, -24], [36, 65, -24], [36, 65, -9], [21, 65, -9]], '#142c38', '#ffdc80', 1.4);
      poly([[21, 65, -24], [36, 65, -24], [36, 53, -28], [21, 53, -28]], '#829eaa99', '#d1b96f', .8);
      for (const x of [22, 34]) {
        line([x, 44, -25], [x, 2, -8], '#c48a51', 2);
        line([x, 44, -25], [x, 2, -36], '#c48a51', 2);
      }
      for (let y = 5; y <= 40; y += 6) {
        let z = -8 - y / 44 * 17;
        line([22, y, z], [34, y, z], '#e1ae78', 1.5);
      }
    }
  }
  function callout(v, label, x, y) {
    const p = project(v);
    const left = x < 400;
    const lineWidth = Math.max(1.4, .85 / sceneScale);
    const radius = Math.max(5, 2.8 / sceneScale);
    trace([[p.x, p.y], [x + (left ? 20 : -20), y], [x, y]], '#bad0d9', lineWidth);
    ellipse(p.x, p.y, radius, radius, '#ffe0a0', lineWidth, '#6d501a');
    text(label, x + (left ? -5 : 5), y - 6, {
      size: 16,
      align: left ? 'right' : 'left',
      maxWidth: left ? x - 14 : sceneWidth - x - 14,
      bottom: true
    });
  }
  function checkMark(x, y) {
    const radius = Math.max(9, 4.2 / sceneScale);
    ellipse(x, y, radius, radius, '#b6d9c0', 1.4, '#263d36');
    trace([[x - radius * .5, y], [x - radius * .15, y + radius * .36], [x + radius * .55, y - radius * .45]], '#e4f8d9', 2.4);
  }
  function asbuilt(x, y, service = false) {
    const width = 184;
    const height = 122 + (labelSize(16) - 16) * 5.4;
    const title = translated(service ? processSceneLabels.servicePlan : processSceneLabels.asBuilt);
    const top = panel(x, y, width, height, title);
    const left = x + 27;
    c.strokeStyle = '#769da9';
    c.lineWidth = 1;
    c.strokeRect(left, top, 130, 48);
    trace([[left, top + 22], [left + 130, top + 22]], '#769da9');
    trace([[left + 58, top], [left + 58, top + 48]], '#769da9');
    c.strokeRect(left + 15, top + 9, 26, 10);
    c.strokeRect(left + 88, top + 31, 28, 12);
    trace([[left + 7, top + 41], [left + 7, top + 7], [left + 48, top + 7], [left + 48, top + 34], [left + 72, top + 34], [left + 72, top + 7], [left + 123, top + 7]], '#ebca75', 2.4);
    if (service) {
      ellipse(left + 72, top + 34, 6, 6, '#ffe093', 1.5, '#b59d52');
      text(translated(processSceneLabels.access), x + width / 2, top + 54, { color: '#ffe0a0', size: 13, align: 'center', maxWidth: width - 24, wrap: false });
    } else {
      checkMark(left + 121, top + 48);
    }
    return y + height;
  }
  function overlays(s, opacity) {
    c.save();
    c.globalAlpha = opacity;
    if (s === 0) {
      callout(route[2], translated(processSceneLabels.plannedRoute), 230, 120);
      callout([18, 77, 14], translated(processSceneLabels.ductwork), 573, 93);
      const p1 = project([-58, 0, -30]),
        p2 = project([58, 0, -30]);
      trace([[p1.x, p1.y + 11], [p2.x, p2.y + 11]], '#7c9da7', .6);
      trace([[p1.x, p1.y + 5], [p1.x, p1.y + 16]], '#7c9da7', .6);
      trace([[p2.x, p2.y + 5], [p2.x, p2.y + 16]], '#7c9da7', .6);
      text(translated(processSceneLabels.coordinatedDesign), (p1.x + p2.x) / 2, (p1.y + p2.y) / 2 + 18, { size: 13, align: 'center', maxWidth: 300, wrap: false });
    }
    if (s === 1) {
      const estimateHeight = 136 + (labelSize(16) - 16) * 8;
      const listTop = panel(22, 56, 204, estimateHeight, translated(processSceneLabels.itemizedEstimate));
      const rowHeight = labelSize(14) * 1.17 + 4;
      [translated(processSceneLabels.cables), translated(processSceneLabels.trays), translated(processSceneLabels.fittings), translated(processSceneLabels.supports)].forEach((v, i) => {
        const y = listTop + i * rowHeight;
        text(v, 34, y, { size: 14, maxWidth: 150, wrap: false });
        const center = y + rowHeight / 2;
        trace([[194, center], [199, center + 5], [207, center - 5]], '#ffe0a0', 2.2);
        if (i < 3) trace([[33, y + rowHeight - 2], [211, y + rowHeight - 2]], '#40555d', .8);
      });
      for (let i = 0; i < 5; i++) ellipse(632, 84, 20 - i * 3.4, 10 - i * 1.55, '#d3b36e', 1.5);
      trace([[646, 88], [660, 95], [668, 91]], '#d3b36e', 1.5);
      const sampleLabel = { color: '#f0d193', align: 'center', size: 14, maxWidth: 145, wrap: false };
      text(translated(processSceneLabels.cable), 632, 99, sampleLabel);
      c.fillStyle = '#5f747c';
      c.fillRect(604, 147, 56, 14);
      c.strokeStyle = '#c8b67d';
      c.strokeRect(604, 147, 56, 14);
      for (let x = 608; x < 660; x += 7) trace([[x, 147], [x, 161]], '#d5c796', 1.2);
      text(translated(processSceneLabels.tray), 632, 168, sampleLabel);
      trace([[616, 213], [616, 233], [650, 233]], '#80959e', 10);
      trace([[616, 213], [616, 233], [650, 233]], '#d2bb78', 1);
      text(translated(processSceneLabels.fitting), 632, 245, sampleLabel);
    }
    if (s === 2) {
      callout(route[1], translated(processSceneLabels.supportsVerified), 223, 106);
      callout(route[5], translated(processSceneLabels.clearanceChecked), 580, 139);
      checkMark(237, 106);
      checkMark(565, 139);
    }
    if (s === 3) {
      for (let i = 0; i < route.length - 1; i++) {
        let a = route[i],
          b = route[i + 1],
          f = (clock * .0015 + i * .17) % 1,
          p = project(a.map((v, j) => v + (b[j] - v) * f));
        c.shadowColor = '#ffda66';
        c.shadowBlur = 10;
        ellipse(p.x, p.y, 2, 2, null, 1, '#fff3b1');
        c.shadowBlur = 0;
      }
      const p = project([-23, 39, -20]);
      let g = c.createRadialGradient(p.x, p.y + 10, 0, p.x, p.y + 10, 43);
      g.addColorStop(0, '#ffe4a470');
      g.addColorStop(1, '#ffe4a400');
      ellipse(p.x, p.y + 10, 43, 35, null, 1, g);
      asbuilt(598, 53, false);
      callout([-23, 39, -20], translated(processSceneLabels.energized), 210, 207);
    }
    if (s === 4) {
      const drawingBottom = asbuilt(598, 53, true);
      const calloutY = Math.max(218, drawingBottom + labelSize(16) * 2.34 + 6);
      callout([28, 65, -16], translated(processSceneLabels.serviceAccess), 576, calloutY);
      const p = project([28, 65, -16]);
      ellipse(p.x, p.y, 21, 11, '#ffe08a', 1.8, null, [4, 4]);
    }
    c.restore();
  }
  function paint(timestamp) {
    const reduced = motionPreference.matches;
    clock = reduced ? 0 : timestamp;
    let overlayAlpha = 1;
    if (rotation) {
      const elapsed = Math.max(0, Math.min(1, (timestamp - rotation.start) / 950));
      const eased = elapsed < .5 ? 4 * elapsed ** 3 : 1 - (-2 * elapsed + 2) ** 3 / 2;
      yaw = rotation.from + (rotation.to - rotation.from) * eased;
      if (elapsed >= .5) shown = rotation.target;
      overlayAlpha = Math.min(1, Math.abs(elapsed - .5) * 3.3);
      if (elapsed >= 1) {
        yaw = rest;
        rotation = null;
        overlayAlpha = 1;
      }
    }
    lift = reduced ? 0 : Math.sin(timestamp * .0013) * 2.5;
    c.setTransform(canvas.width / sceneWidth, 0, 0, canvas.height / sceneHeight, 0, 0);
    c.clearRect(0, 0, sceneWidth, sceneHeight);
    c.save();
    c.translate(400, 346);
    c.scale(hologramScale, hologramScale);
    c.translate(-400, -346);
    expandedField();
    projector();
    c.restore();
    shell(shown);
    flush();
    overlays(shown, overlayAlpha);
  }
  function resizeCanvas() {
    const width = canvas.getBoundingClientRect().width;
    if (!width) return;
    sceneScale = width / sceneWidth;
    const density = Math.min(window.devicePixelRatio || 1, 3, 1800 / width);
    const pixelWidth = Math.round(width * density);
    const pixelHeight = Math.round(pixelWidth * sceneHeight / sceneWidth);
    if (canvas.width === pixelWidth && canvas.height === pixelHeight) return;
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
    paint(performance.now());
  }
  function syncFrames() {
    if (!inView || document.hidden || motionPreference.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      return;
    }
    if (!frame) frame = requestAnimationFrame(renderFrame);
  }
  function renderFrame(timestamp) {
    frame = 0;
    paint(timestamp);
    syncFrames();
  }
  function beginRotation(index, previous) {
    if (rotation?.target === index || (!rotation && index === shown)) return;
    const direction = index >= previous ? 1 : -1;
    let target = rest + TAU * Math.round((yaw - rest) / TAU) + direction * TAU;
    if (direction * (target - yaw) < PI) target += direction * TAU;
    rotation = {
      start: performance.now(),
      from: yaw,
      to: target,
      target: index
    };
  }
  function select(index, manual = false) {
    const previous = active;
    active = index;
    component.style.setProperty('--active-step', index);
    rail.classList.toggle('finished', index === buttons.length - 1);
    buttons.forEach((button, position) => {
      const selected = position === index;
      button.classList.toggle('on', selected);
      button.classList.toggle('past', position < index);
      button.setAttribute('aria-pressed', String(selected));
      if (selected) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
      labels[position].classList.toggle('on', selected);
      labels[position].classList.toggle('past', position < index);
    });
    if (motionPreference.matches) {
      shown = index;
      yaw = rest;
      rotation = null;
      paint(0);
    } else {
      beginRotation(index, previous);
      syncFrames();
    }
    component.dispatchEvent(new CustomEvent('process-stage-change', {
      detail: {
        index,
        manual
      }
    }));
  }
  function stopEntry() {
    timers.forEach(clearTimeout);
    timers = [];
  }
  function chooseManually(index) {
    started = true;
    stopEntry();
    select(index, true);
  }
  function startEntry() {
    if (started) return;
    started = true;
    timers = entryTimes.map((delay, position) => setTimeout(() => select(position + 1), delay));
  }
  buttons.forEach((button, index) => button.addEventListener('click', () => chooseManually(index)));
  labels.forEach((label, index) => label.addEventListener('click', () => chooseManually(index)));
  document.addEventListener('visibilitychange', syncFrames);
  new MutationObserver(() => paint(performance.now())).observe(document.documentElement, {
    attributeFilter: ['lang']
  });
  motionPreference.addEventListener('change', () => {
    if (motionPreference.matches) {
      started = true;
      stopEntry();
      select(active);
    }
    syncFrames();
  });
  component.hidden = false;
  resizeCanvas();
  new ResizeObserver(resizeCanvas).observe(canvas);
  if (motionPreference.matches) {
    started = true;
    select(buttons.length - 1);
  } else {
    select(0);
    paint(performance.now());
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      component.classList.toggle('in-view', inView);
      if (entry.intersectionRatio >= .35) startEntry();
      syncFrames();
    }, {
      threshold: [0, .35]
    }).observe(component);
  } else {
    component.classList.add('in-view');
    startEntry();
  }
})();
