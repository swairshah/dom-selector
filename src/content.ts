// Content script: manages hover highlighting and selection state.

// type SameGroupFn = (ref: Element, candidate: Element) => boolean;

// Access the decider exposed by selector.ts (loaded before this file).
// const sameGroupDecider: SameGroupFn = (window as any).sameGroupDecider;

const sameGroupDecider = (window as any).sameGroupDecider as SameGroupFn;

// --- State ---
let selectionEnabled = false;
let templateSelector: string | null = null;
let lastHover: Element | null = null;

// Overlay root and pools
let overlayRoot: HTMLDivElement | null = null;
let redBox: HTMLDivElement | null = null;
let yellowPool: HTMLDivElement[] = [];

// Utility: create overlay root once
function ensureOverlayRoot() {
  if (overlayRoot) return;
  overlayRoot = document.createElement('div');
  overlayRoot.id = '__ddh_overlay_root__';
  Object.assign(overlayRoot.style, {
    position: 'fixed',
    inset: '0px',
    zIndex: '2147483647',
    pointerEvents: 'none'
  });
  document.documentElement.appendChild(overlayRoot);
}

// Utility: create a box
function createBox(borderColor: string, borderWidth = 2): HTMLDivElement {
  ensureOverlayRoot();
  const el = document.createElement('div');
  Object.assign(el.style, {
    position: 'fixed',
    border: `${borderWidth}px solid ${borderColor}`,
    background: 'transparent',
    boxSizing: 'border-box',
    pointerEvents: 'none',
    borderRadius: '2px'
  } as CSSStyleDeclaration);
  overlayRoot!.appendChild(el);
  return el;
}

// Position a box for given DOMRect
function placeBox(box: HTMLDivElement, rect: DOMRect, inset: number = 0) {
  Object.assign(box.style, {
    left: `${Math.max(0, rect.left - inset)}px`,
    top: `${Math.max(0, rect.top - inset)}px`,
    width: `${Math.max(0, rect.width + inset * 2)}px`,
    height: `${Math.max(0, rect.height + inset * 2)}px`,
    display: rect.width > 0 && rect.height > 0 ? 'block' : 'none'
  } as CSSStyleDeclaration);
}

// Compute a simple unique-ish selector for display
function cssPath(el: Element): string {
  if (!(el instanceof Element)) return '';
  const path: string[] = [];
  let node: Element | null = el;
  while (node && node.nodeType === 1 && node !== document.documentElement) {
    let selector = node.nodeName.toLowerCase();
    if ((node as HTMLElement).id) {
      selector += `#${(node as HTMLElement).id}`;
      path.unshift(selector);
      break;
    } else {
      const cls = (node as HTMLElement).className?.trim().split(/\s+/).filter(Boolean);
      if (cls && cls.length) {
        selector += '.' + cls.slice(0, 2).join('.'); // at most 2 classes to keep short
      }
      const parent = node.parentElement;
      if (parent) {
        const siblings = Array.from(parent.children).filter(ch => ch.nodeName === node!.nodeName);
        if (siblings.length > 1) {
          const index = siblings.indexOf(node) + 1;
          selector += `:nth-of-type(${index})`;
        }
      }
    }
    path.unshift(selector);
    node = node.parentElement;
  }
  return path.join(' > ');
}

// Gather all elements in the same group according to the decider
function gatherSameGroup(ref: Element): Element[] {
  const all = document.querySelectorAll('*');
  const result: Element[] = [];
  for (const el of all) {
    if (el === overlayRoot) continue;
    if (sameGroupDecider(ref, el)) result.push(el);
  }
  return result;
}

// Clear all overlays
function clearOverlays() {
  redBox?.remove();
  redBox = null;
  for (const y of yellowPool) y.remove();
  yellowPool = [];
}

// Update overlays for current hover target
function updateOverlays(target: Element) {
  ensureOverlayRoot();
  if (!redBox) redBox = createBox('red', 2);

  const rect = target.getBoundingClientRect();
  placeBox(redBox, rect, 0);

  // Yellow boxes for same-group elements (excluding the hovered one)
  const same = gatherSameGroup(target).filter(e => e !== target);
  // Reuse / resize pool
  const needed = same.length;
  while (yellowPool.length < needed) yellowPool.push(createBox('yellow', 2));
  while (yellowPool.length > needed) yellowPool.pop()!.remove();

  for (let i = 0; i < needed; i++) {
    const r = same[i].getBoundingClientRect();
    placeBox(yellowPool[i], r, 0);
  }
}

// Event handlers
function onMouseMove(ev: MouseEvent) {
  if (!selectionEnabled) return;
  const t = ev.target as Element | null;
  if (!t || t === document.documentElement || t === document.body) {
    clearOverlays();
    lastHover = null;
    return;
  }
  lastHover = t;
  updateOverlays(t);
}

function onScrollOrResize() {
  if (!selectionEnabled || !lastHover) return;
  updateOverlays(lastHover);
}

function onClick(ev: MouseEvent) {
  if (!selectionEnabled) return;
  // While selecting, prevent page interactions
  ev.preventDefault();
  ev.stopPropagation();
  const t = ev.target as Element | null;
  if (!t) return;
  templateSelector = cssPath(t);
  chrome.runtime.sendMessage({
    type: 'template-set',
    selector: templateSelector,
    tag: (t as HTMLElement).tagName?.toLowerCase() || '',
  }).catch(() => {});
}

// Messaging from side panel
chrome.runtime.onMessage.addListener((msg, _sender, _sendResponse) => {
  if (!msg || typeof msg !== 'object') return;
  if (msg.type === 'toggle') {
    selectionEnabled = !!msg.enabled;
    if (selectionEnabled) {
      ensureOverlayRoot();
      document.addEventListener('mousemove', onMouseMove, true);
      window.addEventListener('scroll', onScrollOrResize, true);
      window.addEventListener('resize', onScrollOrResize, true);
      document.addEventListener('click', onClick, true);
    } else {
      document.removeEventListener('mousemove', onMouseMove, true);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize, true);
      document.removeEventListener('click', onClick, true);
      lastHover = null;
      clearOverlays();
    }
  } else if (msg.type === 'clear-template') {
    templateSelector = null;
    chrome.runtime.sendMessage({ type: 'template-cleared' }).catch(() => {});
  }
});

// On new page load, make sure there are no traces.
(function init() {
  selectionEnabled = false;
  lastHover = null;
  clearOverlays();
})();
