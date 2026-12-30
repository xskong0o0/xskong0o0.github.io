/* A still identity, a thought appearing, and an invitation to explore. */
(() => {
  'use strict';
  const root = document.documentElement;
  const motto = document.querySelector('.motto-text');
  const menu = document.querySelector('.nav');
  const phrase = 'Stay curious. Stay in wonder.';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const timers = new Set();
  let active = false;
  let visited = false;
  let pendingReveal = false;

  function later(fn, ms) {
    const id = setTimeout(() => {timers.delete(id); fn();}, ms);
    timers.add(id);
  }

  function cancelTimers() {
    timers.forEach(clearTimeout);
    timers.clear();
  }

  function settled() {
    cancelTimers();
    motto.textContent = phrase;
    menu.inert = false;
    root.dataset.homePhase = 'settled';
  }

  function reveal() {
    if (!active || root.dataset.homePhase !== 'waiting') return;
    cancelTimers();
    menu.inert = false;
    root.dataset.homePhase = 'revealed';
    later(() => {if (active) root.dataset.homePhase = 'settled';}, 850);
  }

  function finishTyping() {
    if (!active) return;
    motto.textContent = phrase;
    root.dataset.homePhase = 'waiting';
    if (pendingReveal) reveal();
    else later(reveal, 4200); // Keep the doorway discoverable without a visible prompt.
  }

  function begin() {
    cancelTimers();
    pendingReveal = false;
    motto.textContent = '';
    menu.inert = true;
    root.dataset.homePhase = 'initial';
    let index = 0;
    function next() {
      if (!active) return;
      root.dataset.homePhase = 'typing';
      motto.textContent = phrase.slice(0, ++index);
      if (index >= phrase.length) {
        finishTyping();
        return;
      }
      const char = phrase[index - 1];
      // A tiny breath between the two sentences, rather than a mechanical typewriter.
      const delay = char === '.' ? 300 : char === ' ' ? 60 : 37 + (index * 17 % 24);
      later(next, delay);
    }
    later(() => {
      // Let the block cursor appear before the first character is entered.
      root.dataset.homePhase = 'typing';
      later(next, 150);
    }, 430);
  }

  function sync(page) {
    if (page !== 'home') {
      active = false;
      visited = true;
      settled();
      return;
    }
    if (active) return; // A catalog refresh must not replay the intro.
    active = true;
    if (visited || reducedMotion.matches) settled();
    else begin();
    visited = true;
  }

  function requestReveal() {
    if (!active) return;
    const phase = root.dataset.homePhase;
    if (phase === 'waiting') reveal();
    else if (phase === 'initial' || phase === 'typing') pendingReveal = true;
  }

  document.addEventListener('click', requestReveal);
  document.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Tab') {
      requestReveal();
    }
  });
  reducedMotion.addEventListener?.('change', event => {
    if (event.matches && active) settled();
  });

  window.HomeIntro = {sync};
})();
