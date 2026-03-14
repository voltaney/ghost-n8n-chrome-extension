"use strict";

const container = document.getElementById("content");

chrome.storage.local.get("lastResult", ({ lastResult }) => {
  if (!lastResult) {
    container.innerHTML = '<p id="error">結果がありません。ポップアップから「推敲する」を実行してください。</p>';
    return;
  }
  container.innerHTML = renderMarkdown(lastResult);
});

/**
 * markdown 文字列をレンダリングする。
 * ```diff ... ``` ブロックは行ごとに色分けし、それ以外は <p> として表示する。
 */
function renderMarkdown(md) {
  const diffFenceRe = /```diff\r?\n([\s\S]*?)```/g;
  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = diffFenceRe.exec(md)) !== null) {
    // diff ブロック前のテキスト
    if (match.index > lastIndex) {
      parts.push(renderProse(md.slice(lastIndex, match.index)));
    }
    parts.push(renderDiff(match[1]));
    lastIndex = match.index + match[0].length;
  }

  // 末尾の残りテキスト
  if (lastIndex < md.length) {
    parts.push(renderProse(md.slice(lastIndex)));
  }

  return parts.join("");
}

/** diff ブロック外のテキストを <p> タグで包む */
function renderProse(text) {
  const trimmed = text.trim();
  if (!trimmed) return "";
  return '<div class="prose">' +
    trimmed
      .split(/\r?\n\r?\n/)
      .filter(Boolean)
      .map((p) => `<p>${escapeHtml(p.trim())}</p>`)
      .join("") +
    "</div>";
}

/** diff 本文を行ごとに色分けした HTML に変換する */
function renderDiff(diffText) {
  const lines = diffText.split(/\r?\n/);
  // 末尾の空行を除去
  while (lines.length && lines[lines.length - 1].trim() === "") lines.pop();

  const html = lines
    .map((line) => {
      let cls = "ctx";
      if (line.startsWith("+"))       cls = "add";
      else if (line.startsWith("-"))  cls = "del";
      else if (line.startsWith("@@")) cls = "hunk";
      return `<div class="diff-line ${cls}">${escapeHtml(line)}</div>`;
    })
    .join("");

  return `<div class="diff-block">${html}</div>`;
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
