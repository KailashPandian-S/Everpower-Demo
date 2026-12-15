(() => {
  'use strict';
  const section = document.getElementById('why-everpower');
  if (!section) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const full = [0, 0, 760, 540];
  const shared = [[175, 68, 340, 241.58], null, [113, 226, 232, 164.84], [330, 84, 430, 305.53]];
  const models = [...section.querySelectorAll('[data-why-model]')].map(figure => {
    const stage = figure.querySelector('.why-stage');
    const svg = stage.querySelector('.why-illustration');
    const future = svg.querySelector('.future');
    const reset = stage.querySelector('.why-reset');
    const markers = [...svg.querySelectorAll('[data-point]')];
    const engineered = figure.dataset.whyModel === 'engineered';
    const boxes = [...shared];
    boxes[1] = [engineered ? 315 : 275, 236, 306, 217.42];
    let active = -1;
    let box = full;
    let cameraFrame = 0;

    function show(index) {
      active = index;
      const target = boxes[index] ?? full;
      stage.classList.toggle('reveal', engineered && index === 3);
      future.classList.toggle('active', index === 2);
      reset.hidden = index < 0;
      markers.forEach(marker => {
        const point = Number(marker.dataset.point);
        const hidden = index >= 0 && point !== index;
        marker.classList.toggle('off', hidden);
        marker.setAttribute('tabindex', hidden ? '-1' : '0');
        marker.setAttribute('aria-pressed', String(point === index));
        if (hidden) marker.setAttribute('aria-hidden', 'true');
        else marker.removeAttribute('aria-hidden');
      });
      cancelAnimationFrame(cameraFrame);
      if (motion.matches) {
        box = target;
        svg.setAttribute('viewBox', box.join(' '));
        return;
      }
      const origin = box;
      const start = performance.now();
      function move(now) {
        const progress = Math.min(1, (now - start) / 680);
        const eased = 1 - (1 - progress) ** 3;
        box = origin.map((value, i) => value + (target[i] - value) * eased);
        svg.setAttribute('viewBox', box.join(' '));
        if (progress < 1) cameraFrame = requestAnimationFrame(move);
      }
      cameraFrame = requestAnimationFrame(move);
    }

    markers.forEach(marker => {
      const index = Number(marker.dataset.point);
      const activate = () => show(active === index ? -1 : index);
      marker.addEventListener('click', activate);
      marker.addEventListener('keydown', event => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        if (!event.repeat) activate();
      });
    });
    reset.addEventListener('click', () => {
      const last = active;
      show(-1);
      markers[last]?.focus({ preventScroll: true });
    });
    motion.addEventListener('change', () => show(active));

    return { stage, rotors: [...svg.querySelectorAll('[data-rotor]')] };
  });

  let frame = 0;
  function schedule() {
    if (frame || motion.matches || document.hidden || !models.some(model => model.stage.classList.contains('is-visible'))) return;
    frame = requestAnimationFrame(spin);
  }
  function spin(now) {
    frame = 0;
    if (motion.matches || document.hidden) return;
    models.forEach(({ stage, rotors }) => {
      if (!stage.classList.contains('is-visible')) return;
      rotors.forEach((rotor, i) => rotor.setAttribute('transform', 'rotate(' + (now * .001 * Number(rotor.dataset.rotor) + i * 37) % 360 + ')'));
    });
    schedule();
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => entry.target.classList.toggle('is-visible', entry.isIntersecting));
      schedule();
    });
    models.forEach(({ stage }) => observer.observe(stage));
  } else {
    models.forEach(({ stage }) => stage.classList.add('is-visible'));
    schedule();
  }
  motion.addEventListener('change', schedule);
  document.addEventListener('visibilitychange', schedule);
})();
