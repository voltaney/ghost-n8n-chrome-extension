"use strict";

const runBtn = document.getElementById("run-btn");
const settingsBtn = document.getElementById("settings-link");
const statusEl = document.getElementById("status");
const resultArea = document.getElementById("result-area");
const resultEl = document.getElementById("result");

// ----------------------------------------
// 設定ページを開く
// ----------------------------------------
settingsBtn.addEventListener("click", () => {
  chrome.runtime.openOptionsPage();
});

// ----------------------------------------
// ステータス表示ヘルパー
// ----------------------------------------
function setStatus(msg, type = "") {
  statusEl.textContent = msg;
  statusEl.className = type;
}

function setLoading(loading) {
  runBtn.disabled = loading;
  runBtn.textContent = loading ? "送信中…" : "推敲する";
}

// ----------------------------------------
// メイン処理
// ----------------------------------------
runBtn.addEventListener("click", async () => {
  // Webhook URL を storage から取得
  const { webhookUrl } = await chrome.storage.local.get("webhookUrl");

  if (!webhookUrl) {
    setStatus("先に設定画面で Webhook URL を登録してください。", "error");
    return;
  }

  setLoading(true);
  setStatus("テキストを抽出中…");
  resultArea.style.display = "none";

  // 1. アクティブタブでテキスト抽出
  let extractResult;
  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content.js"],
    });
    extractResult = result;
    if (extractResult?.text) {
      // メインページのコンソールに出力
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: (text) => console.log("[Ghost Proofreader] 抽出テキスト:\n" + text),
        args: [extractResult.text],
      });
    }
  } catch (err) {
    setStatus("スクリプト注入に失敗しました: " + err.message, "error");
    setLoading(false);
    return;
  }

  if (extractResult?.error) {
    setStatus(extractResult.error, "error");
    setLoading(false);
    return;
  }

  // 2. n8n Webhook へ送信し、レスポンスを待つ
  setStatus("n8n へ送信中…");
  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: extractResult.text }),
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }

    const data = await res.json();

    // n8n レスポンスのフィールド名はワークフローの出力に合わせて調整してください
    const proofread =
      data?.result ??
      data?.text ??
      data?.output ??
      JSON.stringify(data, null, 2);

    resultEl.value = proofread;
    resultArea.style.display = "block";
    setStatus("完了しました。", "ok");
  } catch (err) {
    setStatus("Webhook 送信エラー: " + err.message, "error");
  } finally {
    setLoading(false);
  }
});
