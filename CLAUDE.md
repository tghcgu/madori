# 間取りクイック3D — 作業のきまり

Claude Code はこのファイルを毎回最初に読む。詳しい引き継ぎ（新しいPCでの再開手順・外部サービス・コードの地図・経緯）は [docs/handover.md](docs/handover.md)。
このPCが使えなくなっても、このリポジトリ（GitHub: tghcgu/madori）だけで作業を続けられるようにしてある。

## どんなアプリか

2Dで間取りを描くと、その場で3Dになるブラウザのツール。Vite + TypeScript + Three.js、個人開発、α版、無料。
主な使い道は創作（漫画・イラストの背景資料、小説の舞台、TRPGのマップ）。

- 本番: https://madori-quick.pages.dev/ （Cloudflare Pages）と https://tghcgu.github.io/madori/ （GitHub Pages）。どちらも `main`
- プレビュー: https://develop.madori-quick.pages.dev/ （`develop`）
- 間取り専用版（3Dなし）: 同じ場所の `/plan/`

## ユーザーとのやり取り

- ユーザーは短い日本語で頼む（例:「続き」「マージ」）。返事は日本語で、短く分かりやすく。
- 「マージ」と言われるまで `main`（本番）に出さない。

## 必ず守ること

1. **本番の前に試しで見せる**: `develop` で作業してテスト → `develop` を push → `npm run check:deploy -- develop` でプレビューに出たのを確かめる → プレビューのURLを見せて待つ → 「マージ」で `main` を `develop` に fast-forward して push → `npm run check:deploy -- main` で本番2か所を確かめる。
2. **2Dと3Dは必ず一致**: 3Dを真上から見た形は、2Dの記号と同じにする。形のデータは `src/furniture-shapes.ts` に置き、2D（`src/main.ts`）と3D（`src/furniture-models.ts`）の両方がそこから作る。変えたら `npm run compare` の見比べ画像で確かめる。前のデザインは消さずに、デザインの1つとして残す。
3. **2Dに文字を出さない**: 家具の記号に文字（「冷」「TV」など）を使わない。新しい部屋・床に既定の名前を付けない。出してよいのは、利用者が書いた名前・テキストだけ。
4. **PL/GMの分け方は入れない**: GM専用の物・隠し扉・PL表示・PL/GM別の画像は 2026-10-02 に外した。頼まれない限り戻さない。
5. **画面の文字には3つの言語の訳を付ける**: 画面に出る日本語の文（ボタン・説明・家具やテンプレートの名前など）を足したり変えたりしたら、`src/i18n/dict-*.ts` に英語・韓国語・繁体字中国語の訳を足す（`tests/i18n.test.mjs` が抜けを見つける。`node --experimental-strip-types scripts/i18n-strings.mjs` で一覧）。画面は日本語で書き、ほかの言語は `src/i18n.ts` が辞書で置き換える。
6. **更新履歴を書く**: 使う人に見える変更は、同じコミットで `src/changelog.ts`（`ja` と `en`、新しい日付を先頭）に足し、`npm run changelog` で README の「## 更新履歴」「## Changelog」をそろえる（`tests/changelog.test.mjs` が食い違いを見つける）。取りやめた機能は載せない。
7. **メールアドレスを出さない**: サイトに連絡用のメールアドレスを載せない（問い合わせは Google フォーム）。個人のメールアドレスをリポジトリに書かない。
8. **消さないファイル**: `public/google6e6567f2912f5067.html` と `public/_redirects`（Google Search Console の確認用）。
9. **見た目をAIっぽくしない**: すりガラスのぼかし（`backdrop-filter`）と、ふわっとした大きな影を使わない。分けるのは線と面の色で（2026-12-04 にユーザーから）。角の丸み（`border-radius`）は使う（一度ぜんぶ角にしたが、2026-12-05 に「やっぱ丸く戻して」で前に戻した）。新しく足す物も、まわりと同じくらい丸める。

## コマンド

| コマンド | 内容 |
| --- | --- |
| `npm ci` | 初回の準備（Node.js 22以上。手元は 24。Node.js の脆弱性の修正が出たら、手元も新しい版にする） |
| `npx playwright install chromium` | E2E・見比べ用のブラウザ。Windows は入っている Edge を使うので不要（ほかのOSだけ。`E2E_BROWSER_CHANNEL` で変えられる） |
| `npm run dev` | 開発用サーバー（http://127.0.0.1:5173/） |
| `npm test` | 単体テスト（Node の `--experimental-strip-types` で `src/*.ts` をそのまま読む） |
| `npm run test:e2e` | 画面を動かすテスト（約12分。いまは `PASS:` の行が72本。`--ui-extras-only`・`--walk-only`・`--room-tools-only`・`--extras-only`・`--languages-only`・`--free-shapes-only`・`--wall-styles-only`・`--map-tools-only`・`--three-style-only`・`--live-three-only`・`--combine-only`・`--double-press-only`・`--roof-color-only`・`--doors-only`・`--floor-order-only` などで一部だけも走らせられる） |
| `npm run test:visual` | 3Dの家具の一覧画像（`.codex/furniture-quality/`） |
| `npm run build` | 型チェック → ビルド → `/plan/` を作る |
| `npm run compare -- [種類,…]` | 2Dの記号と3Dの真上図の見比べ画像（`.codex/compare/`） |
| `npm run changelog` | README の更新履歴を `src/changelog.ts` から書き直す |
| `npm run check:deploy -- develop` / `main` | 公開先が、いまのコミットのビルドになるまで待つ |

## コードで気をつけること

- `src/main.ts` は約13500行。どこに何があるかは docs/handover.md の「コードの地図」。
- 起動の処理は `src/main.ts` のいちばん最後（`// ---- 起動 ----`）。上の方に置くと、後ろで宣言した `let` / `const` を読んで止まる（TDZ。過去に何度も起きた）。
- `src/` のコードはテストが Node でそのまま読むので、`enum`・`namespace`・コンストラクタ引数のプロパティなど、型を消すだけで動かない書き方はしない。テストが読むファイル（`main.ts` 以外）は、読み込んだだけで DOM を触らない（`document` などを使うのは関数の中だけ）。
- 2Dは全体で1つの `ctx` に描く。オフスクリーンの描画や2Dの絵柄（`src/plan-style.ts`）は `ctx` を差し替えて描く。
- テンプレートを足すときは `src/templates.ts`（`TEMPLATE_GROUPS` に並べ、`BUILDERS` に作り方を足す）。壁・ドア・家具の置き方と、部屋の名前が家具に隠れないかは `tests/templates.test.mjs` が確かめる。
- `vite` を使う物（`npm run dev`・E2E・`.codex` の台本）は、作業の場所を大文字の `C:`（`cd "C:/Users/…/madori-main"`）にしてから動かす。小文字の `c:` のままだと「No matching HTML proxy module found」のエラーでアプリが動かない。
- E2E は、テスト用の Vite プラグインで `window.__editorTest` を `main.ts` の後ろに足して中を調べる（`tests/editor.mjs` の先頭）。
- コードのコメントは日本語。コミットメッセージは英語（`git log` に合わせる）。
- `.codex/` は作業用（git に入らない）。大事な物はここに置かない。
