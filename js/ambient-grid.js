/* Everpower Ambient Energy Grid — approved blinking-only edition.
   No dependencies, moving particles, hover effects, or scroll hijacking. */
(() => {
  'use strict';
  const SETTINGS = Object.freeze({
    shineIntensity: 0.20,
    animationSpeed: 0.25,
    gridSpacing: 45,
    breathingAmplitude: 1.8,
    waveX: 3.5,
    waveY: 2.3,
    shineCycle: 12,
    blinkCycle: 8,
    scrollFactor: 0.10,
    maxDpr: 2
  });
  function mount() {
    if (document.querySelector('.everpower-ambient-grid')) return;
    const layer = document.createElement('div');
    layer.className = 'everpower-ambient-grid';
    layer.setAttribute('aria-hidden', 'true');
    const canvas = document.createElement('canvas');
    layer.append(canvas);
    document.body.prepend(layer);
    const g = canvas.getContext('2d');
    if (!g) return; // Static charcoal fallback.
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    let clock = 0, last = 0, scroll = window.scrollY, target = scroll;
    let raf = 0, disposed = false;
    const clamp = v => Math.max(0, Math.min(1, v));
    function draw(time) {
      raf = 0;
      if (disposed || document.hidden) return;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, SETTINGS.maxDpr);
      const pw = Math.round(w*dpr), ph = Math.round(h*dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const reduced = preference.matches;
      const dt = last ? Math.min(0.05, (time-last)/1000) : 0;
      last = time;
      if (!reduced) {
        // 25% is the original preview's normal clock multiplier (1.0).
        clock += dt*(0.4 + SETTINGS.animationSpeed*2.4);
        scroll += (target-scroll)*0.065;
      }
      const t = reduced ? 0 : clock;
      g.fillStyle = '#101113';
      g.fillRect(0, 0, w, h);
      const step = SETTINGS.gridSpacing + Math.sin(t*0.52)*SETTINGS.breathingAmplitude;
      const cycle = (t % SETTINGS.shineCycle)/SETTINGS.shineCycle;
      const envelope = reduced ? 0 : Math.pow(Math.sin(Math.PI*cycle),4)*SETTINGS.shineIntensity;
      const sx = w*0.8, sy = h*0.47, radius = Math.max(130,w*0.43);
      if (envelope > 0) {
        const halo = g.createRadialGradient(sx,sy,0,sx,sy,radius);
        halo.addColorStop(0,`rgba(255,218,136,${envelope*0.18})`);
        halo.addColorStop(0.45,`rgba(255,212,71,${envelope*0.06})`);
        halo.addColorStop(1,'rgba(255,212,71,0)');
        g.fillStyle = halo;
        g.fillRect(0,0,w,h);
      }
      const offset = reduced ? 0 : scroll*SETTINGS.scrollFactor;
      // Preserve node identities across scroll wrapping; visible coordinates
      // match the preview's modulo-based vertical grid shift.
      const rowBase = Math.floor(offset/step);
      const remainder = offset-rowBase*step;
      function P(i,j) {
        const x = w*0.78+i*step, y = h*0.5+j*step-remainder;
        return [x+Math.sin(y*0.012+t*0.48)*SETTINGS.waveX,
                y+Math.sin(x*0.013+t*0.38)*SETTINGS.waveY];
      }
      function bloom(x,y) {
        return envelope*Math.exp(-((x-sx)**2+(y-sy)**2)/(radius*radius*0.53));
      }
      function line(a,b,k) {
        g.beginPath(); g.moveTo(...a); g.lineTo(...b);
        g.strokeStyle = `rgba(255,212,90,${clamp(k)})`;
        g.lineWidth = 0.75; g.stroke();
      }
      function dot(x,y,r,color) {
        g.fillStyle = color; g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fill();
      }
      // Draw only viewport-adjacent grid segments.
      const minI = Math.floor(-w*0.78/step)-2;
      const maxI = Math.ceil(w*0.22/step)+2;
      const minJ = Math.floor(-h*0.5/step)-2;
      const maxJ = Math.ceil(h*0.5/step)+3;
      for (let i=minI;i<=maxI;i++) for (let j=minJ;j<=maxJ;j++) {
        const p = P(i,j), [x,y] = p, logicalJ = j+rowBase;
        const k = 0.028+0.098*clamp(x/w), glow = bloom(x,y);
        line(p,P(i+1,j),k+glow*0.43);
        line(p,P(i,j+1),k+glow*0.43);
        if ((i+logicalJ)%2===0) dot(x,y,1.1,`rgba(255,218,116,${k*1.5+glow*0.4})`);
        if (!reduced && (i*13+logicalJ*7)%5===0) {
          const phase = ((t/SETTINGS.blinkCycle+i*0.173+logicalJ*0.317)%1+1)%1;
          const pulse = Math.pow(Math.sin(Math.PI*phase),8)*clamp((x/w-0.2)*1.4);
          const a = pulse*0.58;
          if (a>0.025) {
            const light = g.createRadialGradient(x,y,0,x,y,8);
            light.addColorStop(0,`rgba(255,224,145,${a*0.42})`);
            light.addColorStop(1,'rgba(255,212,71,0)');
            g.fillStyle = light; g.fillRect(x-8,y-8,16,16);
            dot(x,y,1.5+pulse*0.5,`rgba(255,235,172,${a})`);
          }
        }
      }
      if (!reduced) schedule();
    }
    function schedule() {
      if (!raf && !disposed && !document.hidden) raf = requestAnimationFrame(draw);
    }
    function stop() { if (raf) cancelAnimationFrame(raf); raf=0; last=0; }
    function onScroll() { target=window.scrollY; }
    function onVisibility() { stop(); if (!document.hidden) schedule(); }
    function onPreference() { stop(); schedule(); }
    window.addEventListener('scroll',onScroll,{passive:true});
    window.addEventListener('resize',schedule,{passive:true});
    document.addEventListener('visibilitychange',onVisibility);
    preference.addEventListener('change',onPreference);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    observer?.observe(layer);
    schedule();
    // Optional teardown for single-page applications.
    return () => {
      disposed=true; stop(); observer?.disconnect();
      window.removeEventListener('scroll',onScroll);
      window.removeEventListener('resize',schedule);
      document.removeEventListener('visibilitychange',onVisibility);
      preference.removeEventListener('change',onPreference);
      layer.remove();
    };
  }
  function start() { window.destroyEverpowerAmbientGrid = mount(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();
