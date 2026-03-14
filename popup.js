"use strict";

const webhookInput = document.getElementById("webhook-url");
const runBtn       = document.getElementById("run-btn");
const statusEl     = document.getElementById("status");
const resultArea   = document.getElementById("result-area");
const resultEl     = document.getElementById("result");

// ----------------------------------------
// Webhook URL を storage から復元
// ----------------------------------------
chrome.storage.local.get("webhookUrl", ({ webhookUrl }) => {
  if (webhookUrl) webhookInput.value = webhookUrl;
});

webhookInput.addEventListener("change", () => {
  chrome.storage.local.set({ webhookUrl: webhookInput.value.trim() });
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
  const webhookUrl = webhookInput.value.trim();

  if (!webhookUrl) {
    setStatus("Webhook URL を入力してください。", "error");
    return;
  }

  setLoading(true);
  setStatus("テキストを抽出中…");
  resultArea.style.display = "none";

  // 1. アクティブタブでテキスト抽出
  let extractResult;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content.js"],
    });
    extractResult = result;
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

    // n8n レスポンスのテキストを取り出す
    // フィールド名は n8n ワークフローの出力に合わせて調整してください
    const proofread = data?.result ?? data?.text ?? data?.output ?? JSON.stringify(data, null, 2);

    resultEl.value = proofread;
    resultArea.style.display = "block";
    setStatus("完了しました。", "ok");
  } catch (err) {
    setStatus("Webhook 送信エラー: " + err.message, "error");
  } finally {
    setLoading(false);
  }
});
