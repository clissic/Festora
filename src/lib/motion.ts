const CONTENT_SELECTOR = [
  '#contenido h1',
  '#contenido h2',
  '#contenido h3',
  '#contenido p',
  '#contenido ul',
  '#contenido ol',
  '#contenido figure',
  '#contenido article',
  '#contenido form',
  '#contenido nav',
  '#contenido label',
  '#contenido table',
  '#contenido img',
  '#contenido .actions',
  '#contenido .filters',
  '#contenido .palette-grid',
  '#contenido .palette-row',
  '#contenido .desk-card',
  '#contenido .card',
  '#contenido .showcase-card',
  '#contenido .tabs',
  '#contenido .invite',
  '#contenido a.btn',
  '#contenido button.btn',
  '.footer .container-xl > *',
  '.editor-bar > *',
  '.editor-form > *',
  '.preview-pane > .mode-switch',
  '.editor-shell .invite',
  '.page > p',
].join(', ');

const KEEP_SELECTOR = [
  'article',
  'figure',
  'form',
  'ul',
  'ol',
  'nav',
  'label',
  'table',
  '.actions',
  '.filters',
  '.palette-grid',
  '.palette-row',
  '.desk-card',
  '.card',
  '.showcase-card',
  '.tabs',
  '.invite',
].join(', ');

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function isHiddenInsideInvite(element: Element): boolean {
  const invite = element.closest('.invite');
  return invite !== null && invite !== element;
}

function hasKeepAncestor(element: Element, selected: Set<Element>): boolean {
  let parent = element.parentElement;
  while (parent) {
    if (selected.has(parent) && parent.matches(KEEP_SELECTOR)) return true;
    parent = parent.parentElement;
  }
  return false;
}

function containsAnotherSelected(element: Element, selected: Set<Element>): boolean {
  if (element.matches(KEEP_SELECTOR)) return false;
  for (const other of selected) {
    if (other !== element && element.contains(other)) return true;
  }
  return false;
}

function collectRevealElements(): HTMLElement[] {
  const selected = new Set<Element>();
  for (const node of document.querySelectorAll(CONTENT_SELECTOR)) {
    if (!(node instanceof HTMLElement)) continue;
    if (node.closest('.topbar')) continue;
    if (isHiddenInsideInvite(node)) continue;
    selected.add(node);
  }

  const kept: HTMLElement[] = [];
  for (const node of selected) {
    if (!(node instanceof HTMLElement)) continue;
    if (hasKeepAncestor(node, selected)) continue;
    if (containsAnotherSelected(node, selected)) continue;
    kept.push(node);
  }

  kept.sort(byDocumentOrder);
  return kept;
}

function byDocumentOrder(left: HTMLElement, right: HTMLElement): number {
  if (left === right) return 0;
  const position = left.compareDocumentPosition(right);
  if (position & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
  if (position & Node.DOCUMENT_POSITION_PRECEDING) return 1;
  return 0;
}

function queueReveal(elements: HTMLElement[]) {
  const groups = new Map<Element, HTMLElement[]>();
  for (const element of elements) {
    const parent = element.parentElement ?? document.body;
    const group = groups.get(parent);
    if (group) group.push(element);
    else groups.set(parent, [element]);
  }
  for (const group of groups.values()) {
    group.sort(byDocumentOrder);
    group.forEach((element, index) => {
      element.setAttribute('data-reveal-delay', String(Math.min(index, 5)));
      show(element);
    });
  }
}

function settle(element: HTMLElement) {
  if (element.getAttribute('data-reveal') === 'in') element.setAttribute('data-reveal', 'settled');
}

function show(element: HTMLElement) {
  const state = element.getAttribute('data-reveal');
  if (state === 'in' || state === 'settled') return;
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      if (!element.isConnected) return;
      if (element.getAttribute('data-reveal') === 'settled') return;
      element.setAttribute('data-reveal', 'in');
      if (prefersReducedMotion()) {
        settle(element);
        return;
      }
      const finish = (event: TransitionEvent) => {
        if (event.target !== element) return;
        if (event.propertyName !== 'opacity' && event.propertyName !== 'transform') return;
        settle(element);
        element.removeEventListener('transitionend', finish);
      };
      element.addEventListener('transitionend', finish);
      window.setTimeout(() => settle(element), 2000);
    });
  });
}

export function watchContent(): () => void {
  document.documentElement.classList.add('js');
  if (prefersReducedMotion()) return () => undefined;

  if (!('IntersectionObserver' in window)) {
    queueReveal(collectRevealElements());
    return () => undefined;
  }

  const revealed = new WeakSet<Element>();
  const observer = new IntersectionObserver((entries) => {
    const entering: HTMLElement[] = [];
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (!(entry.target instanceof HTMLElement)) continue;
      observer.unobserve(entry.target);
      entering.push(entry.target);
    }
    queueReveal(entering);
  }, { threshold: 0, rootMargin: '0px' });

  const arm = () => {
    for (const element of collectRevealElements()) {
      const state = element.getAttribute('data-reveal');
      if (state === 'in' || state === 'settled') continue;
      if (!revealed.has(element)) {
        element.setAttribute('data-reveal', '');
        revealed.add(element);
      }
      observer.observe(element);
    }
  };

  document.documentElement.classList.remove('motion-off');
  arm();
  const mutations = new MutationObserver(() => arm());
  mutations.observe(document.body, { childList: true, subtree: true });

  let fallback = 0;
  const scheduleFallback = () => {
    window.clearTimeout(fallback);
    fallback = window.setTimeout(() => {
      if (document.visibilityState !== 'visible') return;
      if (!document.querySelector('[data-reveal="in"], [data-reveal="settled"]')) {
        document.documentElement.classList.add('motion-off');
      }
    }, 2000);
  };
  const onVisible = () => {
    if (document.visibilityState !== 'visible') return;
    document.documentElement.classList.remove('motion-off');
    arm();
    scheduleFallback();
  };

  document.addEventListener('visibilitychange', onVisible);
  scheduleFallback();

  return () => {
    observer.disconnect();
    mutations.disconnect();
    document.removeEventListener('visibilitychange', onVisible);
    window.clearTimeout(fallback);
  };
}

export function startCursorGlow(glow: HTMLElement | null): () => void {
  if (!glow) return () => undefined;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!fine.matches || reduced.matches) return () => undefined;

  let x = window.innerWidth / 2;
  let y = window.innerHeight / 3;
  let targetX = x;
  let targetY = y;
  let frame = 0;

  const tick = () => {
    x += (targetX - x) * 0.16;
    y += (targetY - y) * 0.16;
    glow.style.transform = `translate3d(${x}px,${y}px,0)`;
    frame = window.requestAnimationFrame(tick);
  };

  const move = (event: PointerEvent) => {
    if (event.pointerType && event.pointerType !== 'mouse') return;
    targetX = event.clientX;
    targetY = event.clientY;
    glow.classList.add('is-on');
    if (!frame) frame = window.requestAnimationFrame(tick);
  };

  const leave = () => {
    glow.classList.remove('is-on');
  };

  window.addEventListener('pointermove', move, { passive: true });
  document.addEventListener('mouseleave', leave);

  return () => {
    window.removeEventListener('pointermove', move);
    document.removeEventListener('mouseleave', leave);
    if (frame) window.cancelAnimationFrame(frame);
    glow.classList.remove('is-on');
  };
}
