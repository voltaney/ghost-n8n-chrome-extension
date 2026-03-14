/**
 * Ghost Proofreader - Content Script
 * popup.js から chrome.scripting.executeScript() 経由で呼び出される。
 * ページには自動注入されない。
 * 戻り値は executeScript の結果として popup.js に返る。
 */
(function () {
  "use strict";

  function extractTextFromElement(el) {
    const clone = el.cloneNode(true);
    clone.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
    return clone.innerText.trim();
  }

  const editor = document.querySelector(".gh-koenig-editor");
  if (!editor) {
    return { error: ".gh-koenig-editor が見つかりません。Ghost のエディタページで実行してください。" };
  }

  const paragraphs = [...editor.querySelectorAll("p")]
    .map((p) => extractTextFromElement(p))
    .filter((t) => t.length > 0);

  if (paragraphs.length === 0) {
    return { error: "テキストが見つかりません。本文を入力してから実行してください。" };
  }

  return { text: paragraphs.join("\n\n") };
})();
