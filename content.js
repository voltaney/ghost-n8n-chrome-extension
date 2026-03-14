/**
 * Ghost Proofreader - Content Script
 * gh-koenig-editor 内の p タグからテキストを抽出してconsole.logで確認
 */

(function () {
  "use strict";

  // ----------------------------------------
  // テキスト抽出
  // ----------------------------------------

  /**
   * 要素のHTMLタグを除いた純粋なテキストを返す
   * - <br> は改行に変換
   * - その他のタグ（<a>, <strong>, <em> 等）はテキスト成分のみ取り出す
   */
  function extractTextFromElement(el) {
    // <br> を一時的に改行マーカーに置換してからinnerTextを使う
    // cloneして元DOMを汚さない
    const clone = el.cloneNode(true);

    // <br> → 改行
    clone.querySelectorAll("br").forEach((br) => {
      br.replaceWith("\n");
    });

    // innerText はレンダリング後のテキストを返す（タグ除去済み）
    return clone.innerText.trim();
  }

  /**
   * .gh-koenig-editor 内の全 <p> タグのテキストを収集して返す
   */
  function extractAllParagraphs() {
    const editor = document.querySelector(".gh-koenig-editor");

    if (!editor) {
      return { error: ".gh-koenig-editor が見つかりません" };
    }

    const paragraphs = editor.querySelectorAll("p");

    if (paragraphs.length === 0) {
      return { error: "p タグが見つかりません" };
    }

    const results = [];

    paragraphs.forEach((p, index) => {
      const text = extractTextFromElement(p);

      // 空行はスキップ
      if (text.length === 0) return;

      results.push({
        index: index + 1,
        text,
      });
    });

    return { paragraphs: results };
  }

  // ----------------------------------------
  // ボタンUI注入
  // ----------------------------------------

  function injectButton() {
    // 既にボタンがあれば何もしない
    if (document.getElementById("ghost-proofreader-btn")) return;

    const btn = document.createElement("button");
    btn.id = "ghost-proofreader-btn";
    btn.textContent = "📝 テキスト抽出";
    Object.assign(btn.style, {
      position: "fixed",
      bottom: "24px",
      right: "24px",
      zIndex: "99999",
      padding: "10px 18px",
      background: "#15171a",
      color: "#ffffff",
      border: "none",
      borderRadius: "6px",
      fontSize: "14px",
      cursor: "pointer",
      boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
    });

    btn.addEventListener("click", handleExtract);
    document.body.appendChild(btn);
  }

  // ----------------------------------------
  // メインハンドラ
  // ----------------------------------------

  function handleExtract() {
    console.group("🔍 Ghost Proofreader - テキスト抽出結果");

    const result = extractAllParagraphs();

    if (result.error) {
      console.warn("❌ エラー:", result.error);
      console.groupEnd();
      return;
    }

    console.log(`✅ ${result.paragraphs.length} 件の段落を取得`);
    console.log("─────────────────────────────");

    result.paragraphs.forEach(({ index, text }) => {
      console.log(`[段落 ${index}]`);
      console.log(text);
      console.log("─────────────────────────────");
    });

    // 全文を結合した文字列も出力
    const fullText = result.paragraphs.map((p) => p.text).join("\n\n");
    console.log("📄 全文（結合済み）:");
    console.log(fullText);

    console.groupEnd();
  }

  // ----------------------------------------
  // エディタ検出（遅延マウント対応）
  // ----------------------------------------

  function waitForEditor() {
    // Ghostはクライアントサイドルーティングなので
    // MutationObserver でエディタの出現を監視する
    const observer = new MutationObserver(() => {
      const editor = document.querySelector(".gh-koenig-editor");
      if (editor) {
        injectButton();
        // ボタン注入後は監視を一旦止め、URLが変わるたびに再試行
        observer.disconnect();
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    // 既にエディタが存在する場合は即座に注入
    injectButton();
  }

  // ----------------------------------------
  // エントリーポイント
  // ----------------------------------------

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", waitForEditor);
  } else {
    waitForEditor();
  }
})();
