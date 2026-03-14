"use strict";

const input    = document.getElementById("webhook-url");
const saveBtn  = document.getElementById("save-btn");
const savedMsg = document.getElementById("saved-msg");

// 保存済みの値を復元
chrome.storage.local.get("webhookUrl", ({ webhookUrl }) => {
  if (webhookUrl) input.value = webhookUrl;
});

saveBtn.addEventListener("click", () => {
  chrome.storage.local.set({ webhookUrl: input.value.trim() }, () => {
    savedMsg.style.opacity = "1";
    setTimeout(() => { savedMsg.style.opacity = "0"; }, 2000);
  });
});
