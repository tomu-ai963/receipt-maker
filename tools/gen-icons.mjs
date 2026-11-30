// PWA アイコンを生成する: `node tools/gen-icons.mjs`
// SVG をここで組み立て、public/icons/ に SVG と PNG（resvg で描画）を書き出す。
// デザインを変えるときはこのファイルだけ直して再実行する（PNG を手で編集しない）。
//
// 図柄: 臙脂（アプリのアクセント色 #9e2a2b）の地に、下端がギザギザの白い領収書。
// 見出しの二重線・金額欄の「￥」・受領印（丸印の中にチェック）を線で描く。文字は使わない（フォント差で崩れないように）。
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const OUT = join(ROOT, 'public', 'icons');

const ACCENT = '#9e2a2b';
const INK = '#1f2421';

// 領収書本体（512 四方の座標）。紙の四隅は中心から半径 200 以内に収まる
function receipt() {
  // 下端のギザギザ: 幅 240 を 40 ずつ 6 山
  const teeth = Array.from({ length: 6 }, () => 'l-20 20 l-20 -20').join(' ');
  return `
  <path d="M136 96 H376 V396 ${teeth} Z" fill="#000" opacity=".22" transform="translate(0 10)"/>
  <path d="M136 96 H376 V396 ${teeth} Z" fill="#fff"/>
  <rect x="186" y="128" width="140" height="18" rx="9" fill="${INK}"/>
  <path d="M176 164 H336 M176 173 H336" stroke="${INK}" stroke-width="4"/>
  <rect x="180" y="194" width="152" height="110" rx="6" fill="#f6f4ef" stroke="${INK}" stroke-width="6"/>
  <path d="M228 214 L256 250 L284 214 M256 250 V288 M232 256 H280 M232 274 H280"
        fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M176 334 H276 M176 360 H250" stroke="#cfd6d0" stroke-width="9" stroke-linecap="round"/>
  <circle cx="320" cy="350" r="30" fill="none" stroke="${ACCENT}" stroke-width="7"/>
  <path d="M305 351 L316 362 L336 340" fill="none" stroke="${ACCENT}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
}

// any: 角丸の地。maskable: 全面の地 + 図柄を 0.82 倍（OS が丸や角丸に切り抜いても欠けないように）
function svg({ maskable }) {
  const bg = maskable
    ? `<rect width="512" height="512" fill="${ACCENT}"/>`
    : `<rect width="512" height="512" rx="112" fill="${ACCENT}"/>`;
  const body = maskable
    ? `<g transform="translate(256 256) scale(.82) translate(-256 -256)">${receipt()}</g>`
    : receipt();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${bg}${body}\n</svg>\n`;
}

function png(svgText, size) {
  return new Resvg(svgText, { fitTo: { mode: 'width', value: size } }).render().asPng();
}

await mkdir(OUT, { recursive: true });
const any = svg({ maskable: false });
const mask = svg({ maskable: true });
const files = {
  'icon.svg': any,
  'icon-192.png': png(any, 192),
  'icon-512.png': png(any, 512),
  'icon-192-maskable.png': png(mask, 192),
  'icon-512-maskable.png': png(mask, 512),
  // iOS は自分で角丸にするので全面の地（maskable と同じ図）を使う
  'apple-touch-icon.png': png(mask, 180),
  'favicon-32.png': png(any, 32),
};
for (const [name, data] of Object.entries(files)) {
  await writeFile(join(OUT, name), data);
}
console.log(`public/icons/ に ${Object.keys(files).length} 件を書き出しました`);
