import { runAgent } from './agent.js';

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const query = message?.query ?? "";
  const mode = message?.mode ?? "auto";

  (async () => {
    try {
      const result = await runAgent(query, mode);
      sendResponse(result);
    } catch (err) {
      sendResponse({ error: err.message || String(err) });
    }
  })();

  return true;
});
