const injectContentToTab = (tab: chrome.tabs.Tab): Promise<void> =>
  new Promise((resolve, reject) => {
    if (tab.id === undefined) {
      resolve();
      return;
    }

    // Top frame only: with allFrames, cross-origin iframes in the page
    // fail the whole call with a host permission error
    chrome.tabs.insertCSS(
      tab.id,
      {
        file: 'styles/content.css',
        runAt: 'document_start',
      },
      () => {
        // Manifest V2 surfaces failures via chrome.runtime.lastError
        // instead of a rejected promise
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError);
          return;
        }
        resolve();
      },
    );
  });

// Update extension content for tabs the extension has host permission for
chrome.tabs.query({ url: 'https://qiita.com/*' }, async (tabs) => {
  for (const tab of tabs) {
    // Do not have permission
    if (tab.url === undefined) {
      continue;
    }

    // Skip execute on discarded tab
    if (tab.discarded) {
      continue;
    }

    // Skip tabs whose page is not loaded (e.g. restored but never
    // activated); the declared content script covers them on load
    if (tab.status === 'unloaded') {
      continue;
    }

    // Under some circumstances a Tab may not be assigned an ID
    if (tab.id === undefined) {
      continue;
    }

    try {
      await injectContentToTab(tab);
    } catch (e) {
      // Failures here are non-fatal: the declared content script
      // still runs when the page (re)loads
      console.warn('Qiita Rainbow Header: skipped applying to tab:', tab.status, tab.url, e);
    }
  }
});
