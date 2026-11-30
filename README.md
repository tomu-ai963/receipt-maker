# receipt-maker
領収書メーカー — 宛名・金額・但し書きを入力して印刷できるWebアプリ（控え付きA4印刷、消費税内訳、収入印紙判定）

ホーム画面に追加できる PWA で、一度開けばオフラインでも使えます。

## 構成

- `public/` … 配信するファイル（`index.html` / `app.js` / `sw.js` / `manifest.webmanifest` / `_headers` / `icons/`）
- `wrangler.jsonc` … 静的ファイルを配信するだけの Cloudflare Worker（`receipt.tomu-ai.dev`）
- `tools/gen-icons.mjs` … PWA アイコンの生成元。デザインを変えるときはここを直して `npm run icons`

## ローカルで動かす

```sh
npm install
npm run dev   # http://localhost:8788
```

## デプロイ

```sh
npx wrangler deploy
```
