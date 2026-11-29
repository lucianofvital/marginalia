export function motionSettings(preferences) {
  const reduced = preferences.motion === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.dataset.motion = reduced ? 'off' : preferences.motion;
  return { reduced, intensity: preferences.motion };
}
export function capture(root, page, id, reduced) {
  if (page !== 'ler' || reduced || !window.Flip) return;
  const origin = [...root.querySelectorAll('[data-poem]')].find(node => node.dataset.poem === id);
  if (!origin) return;
  origin.dataset.flipId = id;
  return window.Flip.getState(origin);
}
export function enter(root, { page, id, reduced, intensity, previous }) {
  if (reduced || !window.gsap || ['palco', 'ensaio', 'expressao'].includes(page)) return;
  const short = intensity === 'subtle';
  const reader = root.querySelector('.reader');
  if (previous && reader) {
    reader.dataset.flipId = id;
    const animation = window.Flip.from(previous, { targets: reader, scale: false, duration: short ? .35 : .52, ease: 'power2.out' });
    return () => { animation.progress(1); animation.kill(); };
  }
  const context = window.gsap.context(() => {
    const items = root.querySelectorAll('.page-heading, .editor, .writing-tools, .feature, .poem-card, .login-form, .home-resume, .studio-start');
    const distance = page === 'criar' || page === 'entrar' ? 4 : short ? 4 : 8;
    window.gsap.from(items.length ? [...items].slice(0, 5) : root.firstElementChild, { y: distance, opacity: page === 'criar' ? .76 : .9, duration: short ? .2 : .32, stagger: .035, clearProps: 'transform,opacity', ease: 'power2.out' });
    const heading = root.querySelector('.welcome h1, .writing-heading h1');
    if (heading && !short) window.gsap.from(heading, { clipPath: 'inset(0 0 20% 0)', duration: .48, ease: 'power3.out', clearProps: 'clipPath' });
  }, root);
  const reveal = event => {
    const details = event.target;
    if (!(details instanceof HTMLDetailsElement) || !details.open || root.classList.contains('focus-mode')) return;
    const children = [...details.children].filter(child => child.tagName !== 'SUMMARY').slice(0, 6);
    if (!children.length) return;
    context.add(() => window.gsap.fromTo(children, { opacity: .84, y: 3 }, {
      opacity: 1, y: 0, duration: .2, overwrite: 'auto', clearProps: 'opacity,transform'
    }));
  };
  root.addEventListener('toggle', reveal, true);
  const feature = page === 'inicio' && !short ? root.querySelector('.feature') : null;
  let frame;
  const movePrint = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const rect = feature.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= window.innerHeight) return;
      const position = (rect.top + rect.height / 2 - window.innerHeight / 2) * -.045;
      feature.style.setProperty('--print-shift', Math.max(-18, Math.min(18, position)) + 'px');
    });
  };
  if (feature) window.addEventListener('scroll', movePrint, { passive: true });
  return () => {
    if (feature) {
      window.removeEventListener('scroll', movePrint);
      cancelAnimationFrame(frame);
      feature.style.removeProperty('--print-shift');
    }
    root.removeEventListener('toggle', reveal, true);
    context.revert();
  };
}
