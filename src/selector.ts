// No exports here—this must compile to a classic script for content scripts.


function computeDepth(el: Element): number {
  let d = 0;
  let node: Element | null = el;
  while (node && node.parentElement) { d++; node = node.parentElement; }
  return d;
}

// Default implementation: same DOM depth.
const defaultSameGroup: SameGroupFn = (ref, candidate) => {
  return computeDepth(ref) === computeDepth(candidate);
};

// Expose globally for content.ts to consume.
(window as any).sameGroupDecider = defaultSameGroup;
