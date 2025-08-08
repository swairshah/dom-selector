// Background service worker (MV3). Opens the side panel on icon click.
chrome.runtime.onInstalled.addListener(() => {
  // Nothing required here; side panel default is declared in manifest.
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id) return;
  try {
    await chrome.sidePanel.setOptions({ tabId: tab.id, path: 'sidepanel.html', enabled: true });
    await chrome.sidePanel.open({ tabId: tab.id });
  } catch (err) {
    console.error('Failed to open side panel', err);
  }
});
