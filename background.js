"use strict";

/**
 * Ghost Proofreader - Background Service Worker
 * popup.js からのメッセージを受け取り、n8n webhook へ fetch する。
 * Service worker は host_permissions により CORS をバイパスできる。
 */
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type !== "FETCH_WEBHOOK") return false;

  (async () => {
    try {
      const res = await fetch(message.webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: message.text }),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }

      const data = await res.json();
      sendResponse({ ok: true, data });
    } catch (err) {
      sendResponse({ ok: false, error: err.message });
    }
  })();

  return true; // 非同期レスポンスのためチャネルを維持する（必須）
});
