# DOM Depth Highlighter (Chrome MV3 + TypeScript)

Minimal side panel extension that highlights the hovered element in **red** and all elements at the **same DOM depth** in **yellow**. Click to save a “template” element; clear it from the panel.

https://developer.chrome.com/docs/web-platform/side-panel

## Features

- Side panel UI (not a popup)
- “Start selection” toggles hover selection
- Red outline for hovered element; yellow outlines for same-depth elements
- Click to store a reference/template element (shown in panel); “Clear selected” to reset
- No persistence across page refreshes (selection is disabled and overlays removed on load)
- The “same group” rule is **pluggable** via a single function

## Project structure

```
dom-depth-highlighter/
  manifest.json
  sidepanel.html
  tsconfig.json
  package.json
  src/
    background.ts
    selector.ts   <-- change sameGroupDecider here
    content.ts
    panel.ts
  dist/          <-- built files
```

## Install & Build

```bash
npm install
npm run build
```

Then load the folder in Chrome:

1. Open `chrome://extensions`.
2. Enable **Developer mode** (top-right).
3. Click **Load unpacked** and select the project folder.
4. Click the extension icon to open the side panel.

## Customizing the grouping rule

Edit `src/selector.ts`:

```ts
export type SameGroupFn = (ref: Element, candidate: Element) => boolean;

export function computeDepth(el: Element): number { /* ... */ }

export const defaultSameGroup: SameGroupFn = (ref, candidate) => {
  // Current behavior: same DOM depth
  return computeDepth(ref) === computeDepth(candidate);
};

// Expose the function globally:
(window as any).sameGroupDecider = defaultSameGroup;
```

You can replace `defaultSameGroup` with any logic, e.g., “same tag and class”, “same role attribute”, etc. The content script consumes the global `sameGroupDecider` and will use whatever you set here.

## Notes

- While selection is active, page clicks are intercepted to avoid navigation or other side effects. Stop selection to interact with the page normally.
- Overlays use `pointer-events: none` and the highest z-index.
- The extension does not store any state between page loads.
```

