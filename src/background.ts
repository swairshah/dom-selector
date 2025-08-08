// Background service worker (MV3). Opens the side panel on icon click and via
// keyboard shortcut.
const openTabs = new Set<number>();

chrome.runtime.onInstalled.addListener(() => {
  // Nothing required here; side panel default is declared in manifest.
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id) return;
  try {
    await chrome.sidePanel.setOptions({ tabId: tab.id, path: 'sidepanel.html', enabled: true });
    await chrome.sidePanel.open({ tabId: tab.id });
    openTabs.add(tab.id);
  } catch (err) {
    console.error('Failed to open side panel', err);
  }
});

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command !== 'toggle-panel' || !tab?.id) return;
  const tabId = tab.id;
  try {
    if (openTabs.has(tabId)) {
      await chrome.sidePanel.setOptions({ tabId, enabled: false });
      openTabs.delete(tabId);
    } else {
      await chrome.sidePanel.setOptions({ tabId, path: 'sidepanel.html', enabled: true });
      await chrome.sidePanel.open({ tabId });
      openTabs.add(tabId);
    }
  } catch (err) {
    console.error('Failed to toggle side panel', err);
  }
});
