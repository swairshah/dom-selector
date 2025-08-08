type SameGroupFn = (ref: Element, candidate: Element) => boolean;

declare global {
  interface Window {
    sameGroupDecider: SameGroupFn;
  }
}
