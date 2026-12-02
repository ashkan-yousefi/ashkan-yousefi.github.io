'use strict';

const root = document.documentElement;
const intro = document.querySelector('.intro');
const hero = document.querySelector('.hero');
const work = document.querySelector('.work');
const projects = Array.from(document.querySelectorAll('.project'));
const projectLinks = Array.from(document.querySelectorAll('[data-project-link]'));
const projectImages = Array.from(document.querySelectorAll('[data-art]'));
const headerLinks = Array.from(document.querySelectorAll('[data-nav]'));
const pages = headerLinks.map(link => document.getElementById(link.dataset.nav));
const visualField = document.getElementById('visual-field');
const visualTitle = document.getElementById('visual-title');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let currentProject;
let pendingFrame;

function clamp(value) {
  return Math.min(1, Math.max(0, value));
}

function ease(value) {
  return value * value * (3 - 2 * value);
}

function drawIntro() {
  if (reduceMotion.matches) return;
  const distance = Math.max(0, -intro.getBoundingClientRect().top);
  const travel = Math.max(1, intro.offsetHeight - hero.offsetHeight);
  const progress = clamp(distance / travel);
  const movement = ease(progress);
  const copyFade = ease(clamp((progress - 0.12) / 0.69));
  const footerFade = ease(clamp((progress - 0.04) / 0.52));
  // Keep the portrait visible until the work section has started entering the viewport.
  const blendStart = travel * 0.43;
  const blendEnd = travel + Math.min(innerHeight * 0.28, 240);
  const blend = ease(clamp((distance - blendStart) / (blendEnd - blendStart)));
  hero.style.setProperty('--camera-scale', 1 + 0.34 * movement);
  hero.style.setProperty('--camera-x', -2.7 * movement + 'vw');
  hero.style.setProperty('--camera-y', -12 * movement + 'px');
  hero.style.setProperty('--camera-opacity', 1 - blend);
  hero.style.setProperty('--copy-y', -24 * copyFade + 'px');
  hero.style.setProperty('--copy-opacity', 1 - copyFade);
  hero.style.setProperty('--bottom-opacity', 1 - footerFade);
  hero.style.setProperty('--hero-links', copyFade > 0.88 ? 'none' : 'auto');
  hero.style.setProperty('--footer-links', footerFade > 0.88 ? 'none' : 'auto');
}

function selectProject(project) {
  if (project === currentProject) return;
  currentProject = project;
  projectLinks.forEach(link => {
    const active = link.dataset.projectLink === project.id;
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  projectImages.forEach(image => {
    image.classList.toggle('is-active', image.dataset.art === project.id);
  });
  visualField.textContent = project.dataset.field;
  visualTitle.textContent = project.dataset.title;
}

function drawWork() {
  const sectionBounds = work.getBoundingClientRect();
  if (sectionBounds.top > innerHeight || sectionBounds.bottom < 0) return;
  let activeProject = projects[0];
  const readingLine = innerHeight * 0.53;
  for (const project of projects) {
    if (project.getBoundingClientRect().top <= readingLine) activeProject = project;
    else break;
  }
  selectProject(activeProject);
}

function drawNavigation() {
  let index = -1;
  for (let i = 0; i < pages.length; i++) {
    if (pages[i].getBoundingClientRect().top <= innerHeight * 0.37) index = i;
  }
  if (scrollY + innerHeight >= root.scrollHeight - 3) index = pages.length - 1;
  headerLinks.forEach((link, i) => {
    if (i === index) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

function update() {
  pendingFrame = undefined;
  drawIntro();
  drawWork();
  drawNavigation();
}

function scheduleUpdate() {
  if (pendingFrame === undefined) pendingFrame = requestAnimationFrame(update);
}

function configureMotion() {
  root.classList.toggle('motion', !reduceMotion.matches);
  if (reduceMotion.matches) hero.removeAttribute('style');
  scheduleUpdate();
}

addEventListener('scroll', scheduleUpdate, { passive: true });
addEventListener('resize', scheduleUpdate, { passive: true });
addEventListener('hashchange', scheduleUpdate);
reduceMotion.addEventListener('change', configureMotion);
document.fonts?.ready.then(scheduleUpdate);
configureMotion();
selectProject(projects[0]);
root.classList.add('enhanced');

const copyButton = document.getElementById('copy-email');
const copyStatus = document.getElementById('copy-status');
const email = document.getElementById('email-link').textContent.trim();
let copyTimeout;

copyButton.addEventListener('click', async () => {
  clearTimeout(copyTimeout);
  try {
    await navigator.clipboard.writeText(email);
    copyStatus.textContent = 'Email address copied to the clipboard.';
    copyButton.textContent = 'Copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(document.getElementById('email-link'));
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copyButton.textContent = 'Email selected';
    copyStatus.textContent = 'The address is selected and ready to copy.';
  }
  copyTimeout = setTimeout(() => {
    copyButton.textContent = 'Copy email';
    copyStatus.textContent = '';
  }, 3000);
});

document.getElementById('year').textContent = new Date().getFullYear();
