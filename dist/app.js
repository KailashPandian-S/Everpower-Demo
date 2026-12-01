'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const root = document.documentElement;
const inquiry = $('#inquiry');
const fields = inquiry.elements;
const serviceDialog = $('#service-dialog');
const sectors = {
  industrial: {
    plan: 'Factory utility plan',
    title: 'Factories & industrial facilities',
    description: 'Plan for machinery loads, dependable distribution and room to expand. Coordinate HT/LT, transformer and panel requirements before equipment arrives.'
  },
  commercial: {
    plan: 'Commercial utility plan',
    title: 'Stores, showrooms & offices',
    description: 'Work back from opening day. Coordinate lighting, loads, ventilation, refrigeration allowances and water routes around the fit-out.'
  },
  residential: {
    plan: 'Residential utility plan',
    title: 'Premium homes & villas',
    description: 'Plan concealed routes, lighting, water pressure, backup power and smart controls in step with your architect and interiors.'
  }
};
const plans = {
  industrial: {
    rooms: [['factory',24,24,314,166],['warehouse',24,190,314,90],['powerRoom',338,24,158,125],['waterRoom',338,149,158,131]],
    fixtures: [[42,71,47,27],[106,71,47,27],[170,71,47,27],[234,71,47,27],[42,141,47,27],[106,141,47,27],[170,141,47,27],[234,141,47,27],[50,233,129,19],[198,233,104,19],[359,66,31,47],[402,66,31,47],[446,66,28,47],[395,199,71,43]],
    paths: ['M469 103H351V120H59V140M143 120V144M224 120V144M286 120V92', 'M456 225H355V187H306V166H133', 'M307 66H65V108M166 66V101M275 66V104M307 66v175H187'],
    nodes: [[469,103],[456,225],[307,66]]
  },
  commercial: {
    rooms: [['retail',24,24,340,169],['checkout',24,193,340,87],['powerRoom',364,24,132,105],['waterRoom',364,129,132,151]],
    fixtures: [[44,70,32,94],[102,70,32,94],[160,70,32,94],[218,70,32,94],[276,70,32,94],[61,227,35,26],[128,227,35,26],[195,227,35,26],[262,227,35,26],[382,68,42,39],[435,68,42,39],[413,196,55,41]],
    paths: ['M465 86H353V63H50V139M353 86V243H66M190 63v85', 'M466 210H347V177H75M408 210v42', 'M335 78v77H76M335 112H207V176M335 155v89'],
    nodes: [[465,86],[466,210],[335,78]]
  },
  residential: {
    rooms: [['living',24,24,240,190],['bedroom',264,24,232,144],['powerRoom',24,214,240,66],['waterRoom',264,168,232,112]],
    fixtures: [[46,81,29,95],[83,144,88,31],[194,70,38,75],[296,73,101,63],[414,73,47,38],[179,229,62,36],[410,215,53,37],[306,228,39,25]],
    paths: ['M212 250v-48H60v-74M212 202h65V92h124', 'M460 233H290v-49h93v-58', 'M240 69v60H95M240 69h89v79h119'],
    nodes: [[212,250],[460,233],[240,69]]
  }
};

let language = 'en';
let sector = 'industrial';
let system = 'all';
let activeStep = 0;
let activeService = null;
let activeQuestion = null;
let channel = null;
const english = new Map($$('[data-t]').map(node => [node.dataset.t, node.innerHTML]));

function translated(values) {
  return values[{ en: 0, ta: 1, hi: 2 }[language]];
}

function phrase(key, fallback) {
  if (language === 'en') return fallback ?? english.get(key);
  return copy[key]?.[language === 'ta' ? 0 : 1] ?? fallback;
}

function pressed(buttons, active) {
  buttons.forEach(button => button.setAttribute('aria-pressed', String(button === active)));
}

function icon(name) {
  return '<svg aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
}

function renderServices() {
  const grid = $('#service-grid');
  grid.replaceChildren(...services.map(service => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'service';
    button.setAttribute('aria-haspopup', 'dialog');
    button.innerHTML = icon(service.icon) + '<h3></h3><p></p><small></small>';
    button.children[1].textContent = translated(service.name);
    button.children[2].textContent = translated(service.summary);
    button.children[3].textContent = translated(ui.details);
    button.addEventListener('click', () => {
      activeService = service;
      renderDialog();
      serviceDialog.showModal();
    });
    return button;
  }));
}

function renderDialog() {
  if (!activeService) return;
  $('#dialog-title').textContent = translated(activeService.name);
  $('#dialog-description').textContent = translated(activeService.summary);
  $('#dialog-details').replaceChildren(...activeService.scope.map(detail => {
    const item = document.createElement('li');
    item.textContent = translated(detail);
    return item;
  }));
}

function svgElement(name, attributes) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
  return node;
}

function renderPlan() {
  const { rooms, fixtures, paths, nodes } = plans[sector];
  const plan = $('#utility-plan');
  const background = svgElement('g', {});
  rooms.forEach(([key, x, y, width, height]) => {
    background.append(svgElement('rect', { x, y, width, height, class: 'plan-room' }));
    const label = svgElement('text', { x: x + 11, y: y + 22, class: 'plan-text' });
    label.textContent = translated(ui[key]);
    background.append(label);
  });
  fixtures.forEach(([x, y, width, height]) => {
    background.append(svgElement('rect', { x, y, width, height, rx: 3, class: 'plan-fixture' }));
    background.append(svgElement('path', { d: 'M' + (x + 6) + ' ' + (y + height / 2) + 'h' + (width - 12), class: 'plan-fixture' }));
  });
  const layers = ['power', 'water', 'air'].map((name, index) => {
    const layer = svgElement('g', { class: 'utility-layer', 'data-utility': name });
    const path = paths[index];
    const [cx, cy] = nodes[index];
    layer.append(svgElement('path', { d: path, opacity: '.55' }));
    layer.append(svgElement('path', { d: path, pathLength: 100, class: 'system-current' }));
    layer.append(svgElement('circle', { cx, cy, r: 4 }));
    return layer;
  });
  plan.replaceChildren(background, ...layers);
}

function renderSector() {
  const entry = sectors[sector];
  $('#sector-content h3').textContent = phrase(sector + 'Title', entry.title);
  $('#sector-content p').textContent = phrase(sector + 'Copy', entry.description);
  $('#utility-title').textContent = phrase(sector + 'Plan', entry.plan);
  renderPlan();
  chooseSystem(system);
}

const sectorsButtons = $$('[data-sector]');
sectorsButtons.forEach(button => button.addEventListener('click', () => {
  sector = button.dataset.sector;
  system = 'all';
  pressed(sectorsButtons, button);
  renderSector();
}));

const systemButtons = $$('.system-choices button');
function chooseSystem(value) {
  system = value;
  const button = systemButtons.find(candidate => candidate.dataset.system === value);
  pressed(systemButtons, button);
  $('#utility').dataset.system = value;
  $('#utility-description').textContent = $('#utility-title').textContent + '. ' + translated(ui.planStatus) + ' ' + button.textContent + '.';
}
systemButtons.forEach(button => button.addEventListener('click', () => chooseSystem(button.dataset.system)));

function renderStepButtons() {
  $('#steps').replaceChildren(...steps.map((entry, index) => {
    const button = document.createElement('button');
    button.className = 'step';
    button.type = 'button';
    button.setAttribute('aria-pressed', String(index === activeStep));
    button.setAttribute('aria-controls', 'step-detail');
    const number = document.createElement('span');
    number.textContent = String(index + 1).padStart(2, '0');
    number.setAttribute('aria-hidden', 'true');
    button.append(number, translated(entry.title));
    button.addEventListener('click', () => {
      activeStep = index;
      pressed($$('.step'), button);
      renderStepDetail();
    });
    return button;
  }));
}

function renderStepDetail() {
  const entry = steps[activeStep];
  const panel = document.createElement('div');
  panel.innerHTML = '<p class="eyebrow"></p><h3></h3><p></p><p class="step-output"></p>';
  panel.children[0].textContent = translated(ui.processStep) + ' ' + (activeStep + 1) + ' / ' + steps.length;
  panel.children[1].textContent = translated(entry.title);
  panel.children[2].textContent = translated(entry.description);
  panel.children[3].textContent = translated(entry.output);
  $('#step-detail').replaceChildren(panel);
}

const menu = $('.menu');
const navigation = $('#navigation');
function setMenu(open) {
  navigation.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'));
navigation.addEventListener('click', event => {
  if (event.target.closest('a')) {
    setMenu(false);
    if (menu.getClientRects().length) $(event.target.closest('a').hash)?.focus({ preventScroll: true });
  }
});

const trigger = $('#assistant-trigger');
const assistant = $('#assistant');
function openAssistant(open, restoreFocus = false) {
  assistant.hidden = !open;
  trigger.setAttribute('aria-expanded', String(open));
  if (open) $('#assistant-close').focus();
  if (restoreFocus) trigger.focus();
}
trigger.addEventListener('click', () => openAssistant(assistant.hidden, !assistant.hidden));
$('#assistant-close').addEventListener('click', () => openAssistant(false, true));
$('#assistant-contact').addEventListener('click', () => {
  openAssistant(false);
  $('#contact').focus({ preventScroll: true });
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || serviceDialog.open) return;
  if (!assistant.hidden) openAssistant(false, true);
  else if (navigation.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});

function renderAssistant() {
  $('#assistant-questions').replaceChildren(...questions.map((entry, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = translated(entry.question);
    button.setAttribute('aria-pressed', String(activeQuestion === index));
    button.addEventListener('click', () => {
      activeQuestion = index;
      pressed($$('#assistant-questions button'), button);
      $('#assistant-answer').textContent = translated(entry.answer);
    });
    return button;
  }));
  if (activeQuestion !== null) $('#assistant-answer').textContent = translated(questions[activeQuestion].answer);
}

function showInquiryDraft(activeChannel, href) {
  const isEmail = activeChannel === 'email';
  const fallback = $('#inquiry-fallback');
  const status = $('#inquiry-status');
  fallback.href = href;
  fallback.target = isEmail ? '_self' : '_blank';
  fallback.rel = 'noopener noreferrer';
  fallback.textContent = translated(isEmail ? ui.reopenEmail : ui.reopenWhatsApp);
  status.textContent = translated(isEmail ? ui.readyEmail : ui.readyWhatsApp);
  fallback.hidden = false;
  status.hidden = false;
}

function clearInquiryDraft() {
  channel = null;
  $('#inquiry-status').hidden = true;
  $('#inquiry-fallback').hidden = true;
}

inquiry.addEventListener('input', event => {
  event.target.setCustomValidity('');
  clearInquiryDraft();
});
inquiry.addEventListener('submit', event => {
  event.preventDefault();
  const name = fields.namedItem('name');
  const company = fields.namedItem('company');
  const phone = fields.namedItem('phone');
  name.setCustomValidity(name.value.trim() ? '' : translated(ui.nameBlank));
  company.setCustomValidity(company.value.trim() ? '' : translated(ui.companyBlank));
  const digits = phone.value.normalize('NFKC').match(/\p{Nd}/gu) || [];
  phone.setCustomValidity(digits.length >= 7 ? '' : translated(ui.phoneInvalid));
  if (!inquiry.reportValidity()) return;
  const fieldText = field => fields.namedItem(field).value.trim();
  const optionText = field => fields.namedItem(field).selectedOptions[0].textContent;
  const email = fieldText('email');
  const notes = fieldText('notes');
  const message = [
    'Hello Everpower Electric, I’d like to discuss an MEP project.',
    '',
    phrase('name', 'Your name') + ': ' + fieldText('name'),
    phrase('company', 'Company or project') + ': ' + fieldText('company'),
    phrase('phone', 'Phone / WhatsApp') + ': ' + fieldText('phone'),
    ...(email ? ['Email: ' + email] : []),
    phrase('projectType', 'Project type') + ': ' + optionText('sector'),
    phrase('scope', 'What do you need?') + ': ' + optionText('scope'),
    ...(notes ? [phrase('notes', 'Project note') + ': ' + notes] : [])
  ].join('\n');

  channel = event.submitter?.value === 'email' ? 'email' : 'whatsapp';
  const href = channel === 'email'
    ? 'mailto:everpowerengineers@gmail.com?subject=' + encodeURIComponent('MEP project inquiry | ' + fieldText('company')) + '&body=' + encodeURIComponent(message)
    : 'https://wa.me/916381413466?text=' + encodeURIComponent(message);
  showInquiryDraft(channel, href);
  $('#inquiry-fallback').click();
});

$('#sector-contact').addEventListener('click', () => {
  fields.namedItem('sector').value = sector;
  clearInquiryDraft();
  $('#contact').focus({ preventScroll: true });
});
$('#service-contact').addEventListener('click', () => {
  if (!fields.namedItem('scope').value) {
    fields.namedItem('scope').value = activeService.id === 'consulting' ? 'consulting' : 'unsure';
  }
  clearInquiryDraft();
  serviceDialog.close();
  $('#contact').focus({ preventScroll: true });
});

const marquee = $('.marquee');
const logoItems = [...marquee.children];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let logoAnimations = [];
let marqueeWidth = 0;

function updateMarquee() {
  const width = marquee.clientWidth;
  if (width === marqueeWidth && !reduceMotion.matches && logoAnimations.length) return;

  const previousTiming = logoAnimations[0]?.effect.getComputedTiming();
  const phase = previousTiming?.progress;
  logoAnimations.forEach(animation => animation.cancel());
  logoAnimations = [];
  marqueeWidth = width;

  const logoWidths = logoItems.map(item => item.firstElementChild.offsetWidth);
  const widest = Math.max(...logoWidths);
  const edge = 5;
  const canRoll = !reduceMotion.matches && width > widest + 2 * edge && typeof marquee.animate === 'function';
  marquee.classList.toggle('is-rolling', canRoll);
  if (!canRoll) return;

  const minimumSpacing = 143;
  const pixelsPerSecond = 43;
  const travel = Math.max(width + widest + 2 * edge, logoItems.length * minimumSpacing);
  const duration = travel * 1000 / pixelsPerSecond;
  const start = width + widest / 2 + edge;
  const firstOffset = phase == null ? start - Math.min(70, width / 2) : phase * travel;

  logoAnimations = logoItems.map((item, index) => {
    const half = logoWidths[index] / 2;
    // Fade the whole mark while both edges still fit inside the strip.
    const reveal = start - (width - half - edge);
    const conceal = start - (half + edge);
    const fade = Math.min(10, (conceal - reveal) / 2);
    const positions = [0, reveal, reveal + fade, conceal - fade, conceal, travel];
    const keyframes = positions.map((distance, frame) => ({
      transform: 'translateX(' + (start - half - distance) + 'px)',
      opacity: frame === 2 || frame === 3 ? 1 : 0,
      offset: distance / travel
    }));
    const animation = item.animate(keyframes, { duration, iterations: Infinity });
    const offset = (firstOffset + travel - index * travel / logoItems.length) % travel;
    animation.currentTime = offset / travel * duration;
    return animation;
  });
}

updateMarquee();
reduceMotion.addEventListener('change', updateMarquee);
if ('ResizeObserver' in window) {
  new ResizeObserver(updateMarquee).observe(marquee);
} else {
  window.addEventListener('resize', updateMarquee);
}

if ('IntersectionObserver' in window) {
  const visibility = new IntersectionObserver(entries => entries.forEach(entry => {
    entry.target.classList.toggle('in-view', entry.isIntersecting);
  }));
  $$('[data-motion-region]').forEach(region => visibility.observe(region));
  const reveal = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('revealed');
    reveal.unobserve(entry.target);
  }), { threshold: .12 });
  $$('[data-reveal]').forEach(element => reveal.observe(element));
  const contactVisibility = new IntersectionObserver(([entry]) => {
    root.classList.toggle('contact-in-view', entry.isIntersecting);
  });
  contactVisibility.observe($('#contact'));
} else {
  $$('[data-motion-region]').forEach(region => region.classList.add('in-view'));
}
document.addEventListener('visibilitychange', () => root.classList.toggle('page-hidden', document.hidden));

const languageToggle = $('#language');
const languageMenu = $('#language-options');
const languageChoices = [...languageMenu.children];
const languageCurrent = $('.language-current');

function setLanguageMenu(open, restoreFocus = false) {
  languageMenu.hidden = !open;
  languageToggle.setAttribute('aria-expanded', String(open));
  if (open) {
    setMenu(false);
    languageChoices.find(choice => choice.lang === language).focus();
  } else if (restoreFocus) {
    languageToggle.focus();
  }
}

languageToggle.addEventListener('click', () => setLanguageMenu(languageMenu.hidden, true));
languageToggle.addEventListener('keydown', event => {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  event.preventDefault();
  setLanguageMenu(true);
});
languageMenu.addEventListener('keydown', event => {
  if (event.key === 'Tab' || event.key === 'Escape') {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
    }
    setLanguageMenu(false, true);
    return;
  }
  const current = languageChoices.indexOf(document.activeElement);
  let next;
  switch (event.key) {
    case 'ArrowDown': next = (current + 1) % languageChoices.length; break;
    case 'ArrowUp': next = (current + languageChoices.length - 1) % languageChoices.length; break;
    case 'Home': next = 0; break;
    case 'End': next = languageChoices.length - 1; break;
    default: return;
  }
  event.preventDefault();
  languageChoices[next].focus();
});
const languagePicker = languageToggle.parentElement;
document.addEventListener('pointerdown', event => {
  if (!languageMenu.hidden && !languagePicker.contains(event.target)) setLanguageMenu(false);
});
languagePicker.addEventListener('focusout', event => {
  if (!languageMenu.hidden && event.relatedTarget && !languagePicker.contains(event.relatedTarget)) setLanguageMenu(false);
});

function setLanguage(value) {
  language = value;
  root.lang = value;
  const selected = languageChoices.find(choice => choice.lang === value);
  languageChoices.forEach(choice => choice.setAttribute('aria-checked', String(choice === selected)));
  languageCurrent.lang = value;
  languageCurrent.textContent = selected.dataset.short ?? selected.textContent;
  languageToggle.setAttribute('aria-label', translated(ui.language) + ', ' + selected.textContent);
  languageMenu.setAttribute('aria-label', translated(ui.language));
  $$('[data-t]').forEach(node => {
    const key = node.dataset.t;
    if (language === 'en') node.innerHTML = english.get(key);
    else if (copy[key]) node.textContent = phrase(key);
  });
  $$('[data-placeholder]').forEach(node => {
    node.placeholder = phrase(node.dataset.placeholder, 'Site location, project stage or target handover');
  });
  menu.setAttribute('aria-label', translated(ui.menu));
  $('#assistant-close').setAttribute('aria-label', translated(ui.closeAnswers));
  $('.close').setAttribute('aria-label', translated(ui.closeDetails));
  trigger.setAttribute('aria-label', phrase('quickAnswers'));
  [...fields].forEach(field => field.setCustomValidity(''));
  renderServices();
  renderDialog();
  renderSector();
  renderStepButtons();
  renderStepDetail();
  renderAssistant();
  if (channel) clearInquiryDraft();
}

let preferredLanguage = 'en';
try {
  preferredLanguage = localStorage.getItem('everpower-language') ?? 'en';
} catch {}
setLanguage(languageChoices.some(choice => choice.lang === preferredLanguage) ? preferredLanguage : 'en');
languageChoices.forEach(choice => choice.addEventListener('click', () => {
  if (choice.lang !== language) {
    setLanguage(choice.lang);
    try {
      localStorage.setItem('everpower-language', language);
    } catch {}
  }
  setLanguageMenu(false, true);
}));
root.classList.add('js');

