# Ghost Proofreader

Ghost CMS のエディタ内のテキストを抽出し、n8n 経由で Gemini などの AI に推敲を依頼する Chrome 拡張機能です。

## 機能

- Ghost CMS エディタ（Koenig）の本文テキストを段落単位で抽出
- n8n の Webhook へ POST 送信し、AI による推敲結果を取得
- レスポンス（`diff` 形式の Markdown）を専用タブで色分け表示
- 拡張アイコンをクリックしたときのみ動作（全サイトへの自動注入なし）

## ファイル構成

```
editor-to-n8n/
├── manifest.json   # 拡張設定（MV3）
├── background.js   # Service Worker：n8n への fetch（CORS バイパス）
├── content.js      # テキスト抽出スクリプト（オンデマンド注入）
├── popup.html      # 拡張ポップアップ UI
├── popup.js        # ポップアップのロジック
├── options.html    # 設定画面（Webhook URL 入力）
├── options.js      # 設定画面のロジック
├── result.html     # 推敲結果表示ページ
└── result.js       # Markdown diff レンダラー
```

## セットアップ

### 1. Chrome に拡張を読み込む

1. `chrome://extensions` を開く
2. 右上の「デベロッパーモード」を ON にする
3. 「パッケージ化されていない拡張機能を読み込む」でこのフォルダを選択

### 2. Webhook URL を設定する

1. 拡張アイコンをクリックしてポップアップを開く
2. 「⚙️ Webhook URL を設定する」をクリック
3. n8n の Webhook URL を入力して「保存」

### 3. n8n ワークフローを用意する

- **受信**: `POST` リクエスト、ボディ `{ "text": "..." }`
- **処理**: Gemini / Claude などで推敲
- **返却**: `{ "answer": "```diff\n...\n```" }` 形式で返す

## 使い方

1. Ghost CMS のエディタページを開く
2. 拡張アイコンをクリック
3. 「推敲する」ボタンをクリック
4. n8n の結果を待機中…と表示されたあと、別タブに推敲結果が表示される

## 推敲結果の表示

n8n から返ってきた Markdown の ` ```diff ` ブロックを行ごとに色分けして表示します。

| 行の種類        | 表示色 |
| --------------- | ------ |
| `+` 追加行      | 緑     |
| `-` 削除行      | 赤     |
| `@@` ハンク情報 | 青     |
| 通常行          | グレー |

## 権限

| 権限                           | 用途                                     |
| ------------------------------ | ---------------------------------------- |
| `activeTab`                    | クリック時にアクティブタブへアクセス     |
| `scripting`                    | テキスト抽出スクリプトのオンデマンド注入 |
| `storage`                      | Webhook URL の永続化                     |
| `host_permissions: <all_urls>` | n8n Webhook への fetch（CORS バイパス）  |
