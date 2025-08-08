async function getActiveTabId(): Promise<number | null> {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0]?.id ?? null;
}

const toggleBtn = document.getElementById('toggle') as HTMLButtonElement;
const clearBtn = document.getElementById('clear') as HTMLButtonElement;
const templateDiv = document.getElementById('template') as HTMLDivElement;

let enabled = false;
let currentTabId: number | null = null;

async function sendToTab(msg: any) {
  const tabId = currentTabId ?? await getActiveTabId();
  if (tabId == null) return;
  currentTabId = tabId;
  await chrome.tabs.sendMessage(tabId, msg).catch(() => {});
}

toggleBtn.addEventListener('click', async () => {
  enabled = !enabled;
  toggleBtn.textContent = enabled ? 'Stop selection' : 'Start selection';
  toggleBtn.classList.toggle('active', enabled);
  await sendToTab({ type: 'toggle', enabled });
});

clearBtn.addEventListener('click', async () => {
  await sendToTab({ type: 'clear-template' });
});

// Receive updates from content script
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (!msg || typeof msg !== 'object') return;
  // Ignore messages from other tabs if we have a currentTabId
  if (currentTabId != null && sender.tab?.id != null && sender.tab.id !== currentTabId) return;

  if (msg.type === 'template-set') {
    const label = msg.selector ? `${msg.tag || 'element'} — ${msg.selector}` : 'None';
    templateDiv.textContent = label;
  } else if (msg.type === 'template-cleared') {
    templateDiv.textContent = 'None';
  }
});

// Initialize
(async function init() {
  currentTabId = await getActiveTabId();
  enabled = false;
  toggleBtn.textContent = 'Start selection';
  toggleBtn.classList.remove('active');
  templateDiv.textContent = 'None';
})();
