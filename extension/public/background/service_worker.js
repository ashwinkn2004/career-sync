/**
 * CareerSync Service Worker
 * Routes messages between the popup and the content script.
 * Handles auto-injection and retry for LinkedIn SPA navigation.
 */

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "GET_JOB_DATA") {

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs || tabs.length === 0) {
        sendResponse({ success: false, error: "No active tab found." });
        return;
      }

      const tab = tabs[0];
      const tabId = tab.id;
      const url = tab.url || "";

      // Check if we're on a supported job board. LinkedIn has several SPA
      // routes that can contain jobs or job-like posts.
      const supported =
        /https:\/\/([^/]+\.)?linkedin\.com\/(jobs|feed|posts|search\/results\/content|search\/results\/all)/.test(url) ||
        url.includes("indeed.com") ||
        url.includes("naukri.com") ||
        url.includes("internshala.com/internship") ||
        url.includes("internshala.com/jobs") ||
        url.includes("wellfound.com/jobs");

      if (!supported) {
        sendResponse({
          success: false,
          error: "Please open a job listing on LinkedIn, Indeed, Naukri, Internshala, or Wellfound.",
        });
        return;
      }

      // Try sending message to content script
      // If it fails, inject the script and retry
      trySendMessage(tabId, sendResponse, 0);
    });

    return true; // Keep message channel open for async
  }

  if (message.type === "CLICK_LINKEDIN_APPLY") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs || tabs.length === 0) {
        sendResponse({ success: false, error: "No active tab found." });
        return;
      }

      trySendApplyMessage(tabs[0].id, sendResponse, 0);
    });

    return true;
  }
});

function trySendMessage(tabId, sendResponse, attempt) {
  chrome.tabs.sendMessage(tabId, { type: "GET_JOB_DATA" }, (response) => {
    const err = chrome.runtime.lastError;

    if (!err && response) {
      // Got a response — relay it
      sendResponse(response);
      return;
    }

    if (attempt >= 1) {
      // Already retried once — give up
      sendResponse({
        success: false,
        error: "Could not read the job page. Try reloading the tab and clicking the extension again.",
      });
      return;
    }

    // First attempt failed — inject the content script and retry
    chrome.scripting.executeScript(
      { target: { tabId }, files: ["content/content.js"] },
      () => {
        if (chrome.runtime.lastError) {
          sendResponse({
            success: false,
            error: "Could not inject content script. Are you on a supported job page?",
          });
          return;
        }

        // Wait 800ms for the script to initialize, then retry
        setTimeout(() => {
          trySendMessage(tabId, sendResponse, 1);
        }, 800);
      }
    );
  });
}

function trySendApplyMessage(tabId, sendResponse, attempt) {
  chrome.tabs.sendMessage(tabId, { type: "CLICK_LINKEDIN_APPLY" }, (response) => {
    const err = chrome.runtime.lastError;

    if (!err && response) {
      sendResponse(response);
      return;
    }

    if (attempt >= 1) {
      sendResponse({
        success: false,
        error: "Could not click LinkedIn Apply. Open the LinkedIn job tab and try again.",
      });
      return;
    }

    chrome.scripting.executeScript(
      { target: { tabId }, files: ["content/content.js"] },
      () => {
        if (chrome.runtime.lastError) {
          sendResponse({
            success: false,
            error: "Could not inject content script on this tab.",
          });
          return;
        }

        setTimeout(() => {
          trySendApplyMessage(tabId, sendResponse, 1);
        }, 300);
      }
    );
  });
}
