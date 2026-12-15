'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const root = document.documentElement;
const inquiry = $('#inquiry');
const fields = inquiry.elements;
const serviceList = $('#service-list');
let language = 'en';
let activeStep = 0;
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
  const cards = services.map(service => {
    const card = document.createElement('li');
    card.className = 'service-card';
    card.innerHTML = '<div class="service-card-heading">' + icon(service.icon) + '<h3></h3></div>' +
      '<ul></ul><a class="text-link" href="#contact"></a>';
    const title = card.querySelector('h3');
    title.id = 'service-title-' + service.id;
    title.textContent = translated(service.name);
    card.querySelector('ul').append(...service.scope.map(detail => {
      const item = document.createElement('li');
      item.textContent = translated(detail);
      return item;
    }));
    const link = card.querySelector('a');
    link.dataset.serviceContact = service.id;
    link.setAttribute('aria-describedby', title.id);
    link.textContent = translated(ui.serviceCta);
    return card;
  });
  serviceList.replaceChildren(...cards);
}

const processAnimation = $('#process-animation');
const processDetail = $('#step-detail');
const processLabels = $$('[data-step-label]');
const compactProcessCaption = matchMedia('(max-width: 600px)');

processAnimation.addEventListener('process-stage-change', event => {
  activeStep = event.detail.index;
  processDetail.setAttribute('aria-live', event.detail.manual ? 'polite' : 'off');
  renderStepDetail();
  processDetail.hidden = false;
});

function renderStepDetail() {
  const entry = steps[activeStep];
  processDetail.children[0].textContent = translated(compactProcessCaption.matches ? entry.compactDescription : entry.description);
  processDetail.children[1].textContent = translated(entry.output);
  $('#process-illustration-description').textContent = translated(entry.scene);
}

compactProcessCaption.addEventListener('change', renderStepDetail);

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
  if (event.key !== 'Escape') return;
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

$('#process-contact').addEventListener('click', () => {
  const scope = fields.namedItem('scope');
  if (!scope.value) scope.value = 'both';
  clearInquiryDraft();
  $('#contact').focus({ preventScroll: true });
});

$('a[data-t="backTop"]').addEventListener('click', event => {
  event.preventDefault();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});
serviceList.addEventListener('click', event => {
  const link = event.target.closest('[data-service-contact]');
  if (!link) return;
  const scope = fields.namedItem('scope');
  if (!scope.value) scope.value = link.dataset.serviceContact === 'consulting' ? 'consulting' : 'unsure';
  clearInquiryDraft();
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
  let extraTravel = 0;
  const gapOffsets = logoItems.map((item, index) => {
    const offset = extraTravel;
    const nextWidth = logoWidths[(index + 1) % logoItems.length];
    // Leave room for one full mark as the next one enters on narrow screens.
    const usableGap = width - 2 * edge - (logoWidths[index] + nextWidth) / 2 - minimumSpacing - 4;
    extraTravel += Math.min(Number(item.dataset.gapAfter ?? 0), Math.max(0, usableGap));
    return offset;
  });
  const travel = Math.max(width + widest + 2 * edge, logoItems.length * minimumSpacing + extraTravel);
  const spacing = (travel - extraTravel) / logoItems.length;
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
    const offset = (firstOffset + travel - index * spacing - gapOffsets[index]) % travel;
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
  trigger.setAttribute('aria-label', phrase('quickAnswers'));
  [...fields].forEach(field => field.setCustomValidity(''));
  renderServices();
  processLabels.forEach((label, index) => { label.textContent = translated(steps[index].title); });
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

