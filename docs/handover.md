# 引き継ぎ（間取りクイック3D）

このファイルは、作業していたPCが壊れても、別のPCや別の人・別のAIがここから続けられるように書いた引き継ぎです。
作業のきまりの要約はリポジトリ直下の [CLAUDE.md](../CLAUDE.md)（Claude Code が毎回読む）、使い方の説明は [README.md](../README.md) にあります。

- 更新日: 2026-11-24
- この時点の作業: 「改善点探せ」（2026-11-24）で、自動保存に失敗したときのお知らせ、縦並び（幅1180px以下）で2D・3Dを画面の高さに収める、訳の型の最後の値が空のときの訳し残し、回した文字の範囲、/assets/ をブラウザに長く覚えさせる `public/_headers`。公開状態は `git log origin/develop` と `git log origin/main`、`npm run check:deploy` で確認する
- その前に本番に出た変更（2026-11-18）: 階の並べ替え（タブのドラッグ・＜＞・Shift+[ ]）、狭い2Dの欄で階のボタンを「…」のメニューにまとめる、名前を付けた階・間取りや取り込んだ画像のある保存データが開き直すと読み込めなかった不具合（起動の順番。2026-10-21〜）の修正と、読み込めなかった間取りを開き直すお知らせ。その前（2026-11-15）は、上のバーの間取り専用版のボタンと詰め方、Google のサイト名の控え、線路の幅、「魔法学校」の入口
- **2026-11-16 19:01〜19:02 に、作業フォルダのファイルが何者かに消されていた**（原因は分からない）: `public/` の sitemap.xml 以外の13個（アイコン・robots.txt・Search Console の確認用・`_redirects` など。コミット前に気づいて git から戻した）と、`node_modules` の中の10か所ほど（`@types/three/build` の型など。型チェックが落ちたので `npm ci` で入れ直した）。git の中身（`git fsck`）と、git に入っているファイルは無事だった。`tests/public-files.test.mjs` が public/ を見張る。型チェックや E2E が急に「見つからない」で落ちたら、まず `git status` と `npm ci`

---

## 1. 公開先とリポジトリ

テンプレート生成時の階段開口は `src/template-floors.ts`。`src/floor-outline.ts` の輪郭と穴を2D・3Dで共用し、保存データに含める。保存済みのプランには生成処理をかけない。円形の塔は `src/templates.ts` の `roundRoom` で壁と床の輪郭を共用し、建具だけ直線の弦に置く。

| 何 | 場所 | 中身 |
| --- | --- | --- |
| リポジトリ | https://github.com/tghcgu/madori | すべてのコード・説明・テスト。公開リポジトリ |
| 本番（メイン） | https://madori-quick.pages.dev/ | Cloudflare Pages。`main` を自動でビルド |
| 旧URL | https://madori-5yu.pages.dev/saved/ | 旧プロジェクト `madori`。通常の入口は新URLに301転送。保存済みの間取りはこのURLで開いて書き出せる |
| 本番（予備） | https://tghcgu.github.io/madori/ | GitHub Pages。`main` を GitHub Actions でビルド |
| プレビュー | https://develop.madori-quick.pages.dev/ | Cloudflare Pages のブランチプレビュー。`develop` を自動でビルド |
| 間取り専用版 | 上のどれでも `/plan/` | 3Dを出さない版。同じ間取りデータを使う |

### 旧URLからの転送（2026-12-23）

Cloudflare Pages の `madori-quick` と `madori` は同じリポジトリに連携している。新サイトのビルドコマンドは `npm run build`。旧プロジェクト `madori` のみ、次のビルドコマンドで転送と取り出し口を作る。共通の `public/_redirects` に転送を直接書くと新サイトまで転送されるので注意。Googleの確認ファイルの規則も残す。

```sh
npm run build && mkdir -p dist/saved && cp dist/index.html dist/saved/index.html && printf '\n/ https://madori-quick.pages.dev/ 301\n/index.html https://madori-quick.pages.dev/ 301\n/plan https://madori-quick.pages.dev/plan/ 301\n/plan/ https://madori-quick.pages.dev/plan/ 301\n/plan/index.html https://madori-quick.pages.dev/plan/ 301\n' >> dist/_redirects
```

以前の自動保存はブラウザ内に残る。`/saved/` は旧ドメインで同じアプリを開くための入口。旧サイトで「書き出し」して、新サイトで「読み込み」すると移せる。

---

## 2. 新しいPCで再開する手順

1. **入れる物**
   - Git
   - Node.js 22 以上（手元では 24 を使っていた）。GitHub Actions は22系の最新版（`check-latest`）。Cloudflare Pages はいつもの版（22.16.0）のまま。2026-10-22 に、10月21日の Node.js の脆弱性の修正版 22.23.4 を `.node-version` で指定したら、Cloudflare Pages のビルドがすぐ失敗した（出たばかりの版をまだ入れられないと思われる。ログは Cloudflare のダッシュボードにしかない）ので外した。数日たったら、もう一度 `.node-version` を試す（develop で、プレビューのビルドが通るかを見る）
   - VS Code と Claude Code（いままでと同じ進め方をするなら）
2. **取ってくる**
   ```
   git clone https://github.com/tghcgu/madori.git 間取り作成
   cd 間取り作成
   git checkout develop
   npm ci
   # Windows は入っている Edge でテストするので、これだけでよい。
   # ほかのOSでは、テスト用のブラウザも入れる: npx playwright install chromium
   ```
3. **動くか確かめる**
   ```
   npm run dev        # http://127.0.0.1:5173/ を開く
   npm test           # 単体テスト（1379件）
   npm run test:e2e   # 画面のテスト（約12分。PASS: の行が60本）
   npm run build
   ```
   取ってきたばかりの環境では、E2E が途中の再読み込み（`page.reload`）で止まって失敗することがまれにある（下の「気をつけること」）。もう一度実行すれば通る。
4. **GitHub に push できるようにする**: GitHub のアカウント（tghcgu）でログインする。`gh auth login` か、Git の認証情報マネージャーを使う。
5. **Claude Code で続ける**: このフォルダを開いて話しかける。`CLAUDE.md` は自動で読まれる。前のPCの Claude のメモ（`~/.claude/projects/.../memory`）はPCの中にしかないが、中身はすべて `CLAUDE.md` とこのファイルに移してある。

### Windows で `npm` が動かないとき

PowerShell の実行ポリシーで `npm.ps1` が止められることがある。`npm.cmd` を使うか、Git Bash から実行する（README の「トラブルシューティング」も参照）。

---

## 3. 外部サービスとアカウント

コードには秘密の値（パスワードや API キー）は入っていない。下の物は、リポジトリとは別に、ユーザーのアカウントで管理している。

| サービス | 何に使っているか | 設定のある場所・メモ |
| --- | --- | --- |
| GitHub（tghcgu） | リポジトリ、GitHub Pages、Issues | Pages の公開元は GitHub Actions（`.github/workflows/deploy.yml`）。`main` への push でテストとビルドをして公開する |
| Cloudflare Pages | 本番とプレビュー | GitHub とつないで自動でビルド。本番ブランチは `main`、ビルドは `npm run build`、出力は `dist`、ルートは空欄。`develop` を push すると `develop.madori-quick.pages.dev` にプレビューが出る |
| Cloudflare Web Analytics | 訪問数の計測（Cookieを使わない） | `index.html` の最後のスクリプト。本番のときだけ読み込む |
| Google Search Console | 検索結果への登録 | 確認用の `public/google6e6567f2912f5067.html` と、そのURLを保つ `public/_redirects` は消さない。`public/sitemap.xml`・`robots.txt` もある |
| Google フォーム（文章だけ） | ご意見・ご要望（ログイン不要） | ID `1FAIpQLSd2tDbVHoz1r5CUKdsK221_-KkIjx0U6NSRZFmiZZqPWk7jEg`。「使っている版とブラウザ」の欄 `entry.144245894` に、アプリが使用環境を自動で入れて開く（`main.ts` の `FEEDBACK_FORMS`） |
| Google フォーム（画像付き） | 画像を添えたご意見（Google ログインが必要） | ID `1FAIpQLSfd6lucVdNQ5GqqXep8xos68t2Ri9CatBdMrap5dHaSH-EdeQ`。文章だけのフォームの複製。同じ `entry.144245894` で自動入力しているが、ログインが要るため自動入力が効くかは確かめられていない（空になるなら、そのフォームの「事前入力したURL」からIDを取り直す） |
| Amazon ほしい物リスト | 「支援する」欄 | `index.html` のリンク |

フォームの回答は、フォームを作った Google アカウントで見る。

---

## 4. 公開の仕組み

- `develop` に push → Cloudflare がプレビューをビルド（数分）
- `main` に push → Cloudflare が本番をビルドし、GitHub Actions が GitHub Pages に公開する
- `vite.config.ts`
  - GitHub Pages 用のビルド（`DEPLOY_TARGET=github`）では、置き場所を `/madori/` にする
  - ビルドしたコミットの番号を `__APP_COMMIT__` としてアプリに入れる。Cloudflare では `CF_PAGES_COMMIT_SHA`、GitHub では `GITHUB_SHA`、手元では `git rev-parse` から取る
  - 公開する `dist/sitemap.xml` の `<lastmod>` を、ビルドするコミットの日付にする（`sitemapLastmod`。`public/sitemap.xml` の日付は手で直さない）
  - 開発用サーバーは `.codex/` を見張らない（`server.watch.ignored`）。見張っていると、Windows で E2E が書き込み中の画像を見張ろうとして止まり（EBUSY）、E2E が途中で落ちた（2026-11-12）
- `scripts/plan-edition.mjs`: ビルドした `index.html` を `dist/plan/index.html` にも置く。`index.html` の先頭で場所が `/plan/` なら、`data-edition="plan"` を付けて間取り専用版として動く
- **公開されたかの確かめ方**: `npm run check:deploy -- develop`（または `main`）。公開中の JavaScript に、いまのコミットの番号が出るまで待つ
- 公開されないときに見る所:
  - Cloudflare のダッシュボードにあるビルドのログ
  - GitHub の Actions にある「Deploy to GitHub Pages」の結果（`npm test` が失敗すると止まる）
    - このPCには `gh` がないので、結果はサインインなしの API で見る: `curl -s "https://api.github.com/repos/tghcgu/madori/actions/runs?branch=main&per_page=3"`（失敗の文は `…/check-runs/<ジョブの番号>/annotations`）
    - 最後の `actions/deploy-pages` だけが「No artifacts named "github-pages" were found」で失敗するのは、一時的なもの（2026-11-24。上げたファイルはあった）。GitHub の画面で「Re-run failed jobs」を押すか、空のコミット（`git commit --allow-empty`）を `develop` → `main` に流して公開し直す（中身は変わらない）

---

## 5. いつもの作業の流れ

1. `develop` が `main` と同じかを確かめてから始める（`git fetch` → `git rev-list --left-right --count origin/main...develop`）。
2. `develop` で作る。
   - 使う人に見える変更なら、`src/changelog.ts` に今日の日付で書き、`npm run changelog` を実行する。
   - 説明が変わるなら、README も日本語と英語の両方を直す。
3. テストする。
   - 必ずやる: `npm test`、`npm run test:e2e`、`npm run build`
   - 家具を変えたら: `npm run test:visual` と `npm run compare`
4. コミットして `develop` を push する（コミットメッセージは英語）。
5. `npm run check:deploy -- develop` でプレビューに出たのを確かめる。できれば画面でも操作してみる。
6. ユーザーにプレビューの URL と、変えた所を短く伝えて、「マージ」を待つ。
7. 「マージ」と言われたら、`main` に fast-forward して push する。
   ```
   git checkout main && git merge --ff-only develop && git push origin main && git checkout develop
   ```
8. `npm run check:deploy -- main` で本番2か所を確かめて、伝える。

---

## 6. 守ること（と、そうなった理由）

| きまり | 理由・経緯 |
| --- | --- |
| 本番の前にプレビューで見せ、「マージ」で本番へ | 2026-10-02、確かめないまま本番に出た変更が続いたとき「まず本番じゃなくて試しで俺に見せてね」と言われた |
| 2Dの記号と、3Dを真上から見た形を必ず同じにする | 2026-09-29、岩の2Dと3Dの形が違っていたとき「2dと3Dがあってないのはぜったいにやめろ」と強く言われた。形のデータは `src/furniture-shapes.ts` で共通にする。3Dが難しいときは、2Dだけのデザイン（`FURNITURE_VARIANTS_2D_ONLY`。3Dは標準の形のまま）にしてもよい |
| 前のデザインは消さずに残す | 「昔の差分も残してほしい」。記号やモデルを作り直すときは、前の物を別デザインとして残す（例: 観葉植物の「らせんの葉」） |
| 2Dの記号に文字を使わない。部屋・床に既定の名前を付けない | 2026-09-25、「冷」「TV」などの文字の記号に「文字は絶対に使うな すぐに戻せ」、既定の名前「部屋 9」に「デフォルトで文字いらない」。見分けは線・形・塗り分け・図柄（冷蔵庫の雪の結晶など）だけで。数字や文字に見える形（小さな楕円2つが「00」に見えるなど）も避ける |
| PL/GM の分け方（GM専用・隠し扉・PL表示・PL/GM別の画像）は入れない | 2026-10-02 のプレビューを見て「PL用GM用とかはいらないかな」。本番に出す前に外した |
| 更新履歴を書く | 2026-10-04「これまでの更新履歴つけろ」。アプリの左の欄と README に、日付ごとに載せる |
| サイトにメールアドレスを載せない | 2026-10-03、前に載せていた連絡用のアドレスを、ユーザーの希望で消した。問い合わせは Google フォームと GitHub Issues だけ |
| 新しい家具やデザインは歓迎 | 「もっと差分とか新しい3D作れ」。増やすときも上の決まり（2D=3D、文字なし）を守る |

---

## 7. コードの地図

### ファイル

| ファイル | 内容 |
| --- | --- |
| `index.html` | 画面の部品（上のバー、左の欄、2Dと3Dの欄、メニュー）。先頭で間取り専用版かどうかを見分ける |
| `src/main.ts` | アプリ本体（約8500行）。状態、2Dの描画と操作、選択中の欄、3Dの組み立て、保存、書き出し、メニュー |
| `src/furniture-catalog.ts` | 家具の種類（名前・標準の大きさ。`FURNITURE_DEFS`）と、デザインの名前（`FURNITURE_VARIANTS`。2Dと3Dで共通の番号）、一覧の分類（`FURNITURE_GROUPS`。どの種類も1つの分類の `kinds` に入り、`also` でほかの分類にも重ねて出す。`doorStyles` でその分類にもドアを出す） |
| `src/furniture-shapes.ts` | 2Dと3Dで共通の形のデータ（岩・池・足跡・血・破片・人の模型の骨組みなど）。部品で組む家具（`PART_KINDS`: 和風の家具・鳥居・学校やお店の設備・遊具など89種類）は `furnitureParts()` が部品（箱・円柱・輪・横倒しの円柱・楕円体・傾けた板）の並びを返し、2D（`drawFurnitureSymbol`）は低い順に真上から描き、3D（`buildFurnitureModel`）は同じ部品を立体にする。材質は `PART_MATERIALS`（色を変えられる部品は `tintable`、ガラスは `opacity`、炎は `glow`）。壁に掛ける物は `MOUNTED_PART_KINDS`。部品を作る道具は `createPartBuilder()`（`furniture-more.ts` も同じ物を使う） |
| `src/furniture-more.ts` | 2026-10-21 に足した家具・小物261種類（248種類と、天井に付ける物13種類。`MORE_DEFS`: 名前・大きさ・高さ・分類 `group`・壁や天井に付く `mounted`・机にのせる小物 `small`・検索の語）と、その部品（`moreFurnitureParts()`）。`furniture-catalog.ts` が `FURNITURE_DEFS` と分類に、`furniture-shapes.ts` が `PART_KINDS` に自動で入れる。`furniture-shapes.ts` は型だけ読む（読み込みの輪にしない） |
| `src/furniture-models.ts` | 家具の3Dモデル（`buildFurnitureModel`）。種類ごとの `case` |
| `src/opening-models.ts` | ドア・引き戸・和風の建具・窓の3Dモデル |
| `src/opening-shapes.ts` | ドアの種類（`DOOR_STYLES`: ドア・両開きドア・引き戸・障子・襖・格子戸・板戸・門扉・開口・壁の大穴・崩れ落ちた壁）と、2D・3D共通の戸の並び（`slidingPanels`）・組子や格子の位置（`panelBars`）・門扉の板（`gateSlats`）・壊れた壁の切る高さ（`BROKEN_CUTS`）と残る壁の形（`brokenWallOutline`）・かけら（`brokenRubble`） |
| `src/geometry.ts` | 壁の開口（ドア・窓の所を抜く。壊れた壁は `range` で切る高さを決める）、床の分け方 |
| `src/room-contents.ts` | 部屋の中身（部屋を動かす・消すときに一緒に扱う物）を決める `roomContents`。家具・文字・図形は、中心を含むいちばん小さい部屋の物。壁・ドア・窓は、両端と真ん中がその部屋の中か縁にあり、真ん中がほかの部屋（その部屋を囲む大きな部屋は除く）にかからない物（隣の部屋との境の壁は動かさない） |
| `src/wall-snap.ts` | 壁ぎわに置く家具の向きと位置（`snapToWall`）。家具の背（回す前の奥）を、いちばん近い壁に向けて、背が壁の面に付く所に置く。背が壁の面から `WALL_SNAP_GAP`（20cm）以内のときだけ |
| `src/brush-area.ts` | ペンで塗った線を、幅のある帯の多角形（穴あり）にする（`brushStroke`）。合わせる・けずる・重なり（polygon-clipping）と、床の輪郭・穴への変換（`floorFromRegion`）。床や池などを「ペンで塗る」「けずる」で使う |
| `src/free-shapes.ts` | 自由な形（池・花壇・芝生・ラグはなぞって囲んだ形や塗った形で、穴 `holes` も持てる。川・小道・生け垣・石垣・フェンス・竹垣・線路・飛び石はなぞった道すじ）。道すじ（`path`、中心が原点の割合）を、なめらかにして点を減らした輪郭・中心線にし、石や杭・枕木の位置を決める。2D（`drawFreeShape2d`）は太い線（角は丸い）で、3D（`buildFreeShape`）は区切りごとの箱と曲がり角の丸い柱で、同じ帯を作る。3Dは道すじの座標のまま作る（範囲に合わせて伸び縮みしない。`Model.finish` の `exact`） |
| `src/three-style.ts` | 3Dの絵柄15種類（`THREE_STYLES`）。標準・リアル以外は、色と法線・奥行きを別に描いてから画面全体に効果をかける（`POST_FRAGMENT_SHADER`）。リアルは物の間の暗がり（`AO_FRAGMENT_SHADER`）とトーンマッピング（`REAL_COMPOSITE_FRAGMENT_SHADER`）、材質の名前から木・布・金属などに分けて（`realMaterialKind`）シェーダーに模様と光り方を足す。three.js を読み込まない（テストが読む） |
| `src/walk.ts` | 3Dを歩いて見る（一人称視点）の決まりと計算。目の高さ（`WALK_EYES`）・画角・歩く速さ・体の半径（`WALK_RADIUS` 25cm）、キーで動く量（`walkStep`）、押した所へ歩く量（`goalStep`）、壁に沿ってすべる量（`slideAlongWall`）、ドラッグで向きを変える量（`lookTurn`）、歩き始める所（`walkStartPoint`: 見ていた所がある部屋の真ん中）と向き（`openYaw`: 目の前が壁なら開けた向きへ）。three.js を読み込まない（テストが読む） |
| `src/plan-style.ts` | 2Dの絵柄17種類（`PLAN_STYLES`、分類は `PLAN_STYLE_GROUPS`）。描き先を包んで、線・塗り・文字の描き方を変える |
| `src/templates.ts` | テンプレートの分類（`TEMPLATE_GROUPS`、11の分類に153種類）と、そのうち148種類の間取りのデータ（`BUILDERS`）。部屋を並べると壁を自動で立てる、小さな作り方（`planBuilder`）で書く。住まいの4種類と作例は `main.ts` |
| `src/surfaces.ts` | 床材22種類（フローリング・畳・大理石・石畳・アスファルト・砂利・水面など）の模様。`surfaceCanvas()` の1枚の模様を2Dと3Dの両方が使い、`surfaceTileCm()` がその模様1枚の大きさ（畳は360cm、モザイクは50cmなど）。端にかかる粒は反対側にも描いて継ぎ目を出さない |
| `src/colors.ts` | カラーコード（透明度つき）の読み取り |
| `src/translucency.ts` | 透明度のある色の3Dの材質 |
| `src/persistence.ts` | ブラウザに保存した間取りの読み込みと、壊れていたときの復旧・原本の退避 |
| `src/changelog.ts` | 更新履歴のデータ（アプリの「更新履歴」と README の元） |
| `src/i18n.ts` | 画面の言語（日本語・英語・韓国語・繁体字中国語）。画面の文字は日本語のまま書き、日本語以外では、画面に出た文字と人に見える属性（title・aria-label・placeholder・alt・label）を MutationObserver で辞書の訳に置き換える。`{0}` の型（「{0}個を選択中」など）は数字や中の値ごと訳し、型にもない文は「・」「（）」などで区切って訳す。確かめの窓（confirm・alert）も訳す。キャンバスに描く文字（部屋の広さの帖など）は描く所で `t()` を通す。置き換えない所は `data-i18n-skip`（言語の選択・更新履歴）。言語は `localStorage` の `madori-quick-3d-language` と URL の `?lang=`。ブラウザの言語からは決めない（検索エンジンが日本語のまま読むように） |
| `src/i18n/` | 辞書（日本語 → [英語, 韓国語, 繁体字]）。`dict-ui.ts`（画面）・`dict-looks.ts`（絵柄・床材など）・`dict-furniture.ts`（家具）・`dict-templates.ts`（テンプレートと部屋の名前）を `dictionary.ts` がまとめる。日本語以外を選んだときだけ読み込む（ビルドでは別のファイル） |
| `src/styles.css` | 見た目。狭い画面の切り替え（1339px以下でお知らせを隠す、1039px以下で上のボタンを絵だけ、760px以下でスマホの縦並び） |
| `scripts/` | `plan-edition.mjs`（/plan/ を作る）、`compare-2d-3d.mjs`、`changelog-readme.mjs`、`check-deploy.mjs`、`i18n-strings.mjs`（コードと index.html から画面の日本語を集め、訳がない物を出す。検索の語・字体・シェーダーは集めない） |
| `tests/` | `*.test.mjs` は単体テスト、`editor.mjs` は画面のテスト（E2E）、`furniture-visual.mjs` は3Dの一覧画像 |

### `src/main.ts` の中（`// ---- 見出し ----` で区切ってある。行番号は変わるので、関数名で探す）

- **データ**
  - `PlanState` / `Entity`（部屋・壁・ドア・窓・家具・図形・テキスト）と `state`
  - 読み込むときは `normalizePlan` / `normalizeEntity` で値を確かめて直す（保存データ、JSONの読み込み、テンプレートのどれも通る）
  - 変更は `commitState()` で「元に戻す」の履歴に入れ、ブラウザに保存する。丸ごとの入れ替えは `replaceState()`
  - 保存データを読むのは `let state = loadInitialState()`（ファイルの上の方）。そこから呼ぶ関数が使う値は、その行より前に宣言する（`tests/startup-order.test.mjs` が見張る）。前に読み込めずに退避した元データを開き直すお知らせは `offerRecoveredBackup()`（`persistence.ts` の `listBackups`）
- **階**
  - タブは `renderFloorTabs()`、狭いときの詰め方は `fitPlanBar()`（「…」のメニューは `openFloorMenu()`）。追加・複製・削除は `addBasement`・`addFloorAbove`・`duplicateActiveFloor`・`removeActiveFloor`、並べ替えは `moveFloor`（タブのドラッグは `startFloorTabDrag` ほか）、名前は `renameFloor`
- **上のバー**
  - お知らせの文 `setupTopNote()`、入りきらないときの詰め方 `fitTopbar()`・`topbarFits()`・`setupTopbarFit()`（styles.css の `data-compact`）
- **2Dの描画**
  - `render2d()` → `drawStyledPlan()`（絵柄の切り替え）→ `drawPlan()`
  - `drawPlan()` は、方眼・部屋・ほかの階の透過・ラグとペン・壁・窓・ドア・家具・図形・屋根・テキスト・選択のつまみの順に描く
  - 家具は `drawFurniture2d()` → `drawFurnitureSymbol()`（種類ごとの `case`）
  - 文字（2026-10-11）: `src/text-layout.ts` が横書き・縦書きの位置と寸法を共通計算。自由テキストは `size`、部屋名は `labelSize`（未指定で従来の自動値）、両方 `writingMode` を保存。書き出し・ヒット判定も同じ計算を使う
  - 自由な床: Room の `outline` は外枠に対する0〜1の頂点配列。`src/floor-outline.ts` で検証・変換・重なりの差分を扱う（polygon-clipping）。凹形・穴を Three.js の ExtrudeGeometry で床スラブにし、草も実際の輪郭内だけに生やす。交差した頂点編集は受け付けない
  - 3D操作: `threeMoveId` がダブルクリックで始める家具移動モード。左ドラッグ（指1本）の回転は OrbitControls を使わず（`enableRotate = false`）、`startThreeOrbit`・`orbitAround` が押した点（`orbitPivotAt`）のまわりにカメラと注視点を回す。上下の制限はなし。拡大縮小と右ドラッグは OrbitControls。`screenSpacePanning = true` で右ドラッグは画面に沿う移動になり、高さも変わる。選択解除・Escで移動モードを終える
  - 階段（2026-10-11）: `src/stairs.ts` が直下階の階段を参照表示する。上階の2D・PNGでは下り矢印を描き、データと3Dには追加しない。同じ配置の実物が編集中の階にあるときは実物を優先。表示の範囲は全体表示・PNGにも含める。選択欄の `useLowerStairButton` は重複した実物を取り消し可能な操作で削除する。テンプレートの最上階は重複階段を含めない（保存データには自動削除をかけない）
  - アパートの外階段は1Fから2F廊下へ上がり、2Fには到着側の踊り場だけを置く。床が階段を覆わないことと廊下への接続は `tests/templates.test.mjs` で確認する。利用者が描いた床に自動で開口を追加する機能ではない
  - 別デザインは `SYMBOL_VARIANTS`（「2D記号の別デザイン」の見出し）
  - 2Dは全体で1つの `ctx` に描く。オフスクリーン（透かす階・透明度のある色・画像の書き出し・記号の見本）は `ctx` を差し替える
- **操作**
  - `handlePointerDown/Move/Up`（`drag` の状態）、当たり判定は `hitTest()`、キーは `keydown`（R・F・V・L・Delete・Ctrl+Z/Y）
  - 左の一覧は `buildFurniturePicker()`、`FURNITURE_GROUPS`（分類）と `PALETTE_ORDER`（建具・階段・床材・屋根・図形の壁も含めた、よく使う順の並び）、`SEARCH_KEYWORDS`（検索の別名）。検索の結果では、重ねて出している物を上の分類の1つだけにする（`paletteItemKey`）
  - 置く・消すツールのままのダブルクリック（2回タップ）: 1回目のクリックで置いた・消した物を `lastPlanClick`（3Dは `lastThreeClick`）に覚え、`DOUBLE_PRESS_MS` 以内に同じ所をもう1回押したら `revertLastClick()` で取り消して（「やり直し」にも残さない）、そこにある物を選ぶ
- **選択中の欄**: `updatePropertiesPanel()` が選んだ物に合わせて HTML を作る（人の模型・ペン・足跡・破片はそれぞれの `…EditorHtml` と `bind…`）
- **3D**
  - `rebuildThree()` が状態から3Dの場面を作る（床、開口を抜いた壁、建具、家具、屋根）
  - カメラは `OrbitControls`。影と光は「3D」の見出しのあたり
  - 近接時のズーム（2026-10-10）: `change` イベントで注視点が1m未満に近づいたら、カメラの位置・向きを保って視線の1m先へ送る。窓・壁の向こうまで前進でき、ホイールとピンチに共通。`minDistance` を下げるだけでは注視点を越えられない。`tests/camera-editor.mjs` が室内への進入・後退・視点保存を検証する（`node tests/camera-editor.mjs <URL>` で公開版でも確認できる）
  - 歩いて見る（2026-12-04、`// ---- 3D: 歩いて見る（一人称視点） ----`）: `walk`（`WalkState`。立っている所は2Dの cm、階は `floorId`、歩く前の視点 `orbit` は場面の原点からの位置で持つ）。`startWalk`・`stopWalk`・`applyWalkCamera`（カメラと注視点を目の高さに置き、OrbitControls は `enabled = false` にして `update()` だけ使う）・`stepWalk`（毎コマ `animate3d` から。キー・押した所への道のり・2Dで階を切り替えたら `settleWalk` でその階の部屋の中へ）。壁の当たりは `walkWallHit`（壁と図形の壁のメッシュだけに、ひざと胸の高さで横向きの光線。裏の面と上下を向いた面は数えない）→ `walkCollide`（すべらせる）→ `walkPushOut`（壁から体の半径まで押し戻す）。ドア・窓の所は壁のメッシュに穴があるので通れる。家具は通り抜ける。2Dの印は `#walkLayer`（`syncWalkMarker`、ドラッグで所と向きを変える）。目の高さと画角は `viewState.walk` に覚える（歩いていること自体は覚えない）。歩いている間のキーは `handleWalkKeyDown` がふだんのキー（矢印で家具を動かす・Esc で選択を外す）より先に受け取る
- **書き出し**
  - JSON
  - 画像は `exportPlanImages()` / `renderPlanImage()`（2D）と `exportThreeImage()`（3D）
- **そのほか**
  - 更新履歴は `setupChangelog()`、クレジットのコピー、ご意見フォームは `setupFeedbackForm()`、間取り専用版とお知らせは `setupEdition()`
  - テンプレートは `makeTemplate()` → `buildTemplate()`。`src/templates.ts` にあるテンプレートを先に見て、なければ `main.ts` の物（住まいの4種類と、大きなデータを持つ「サンプル（作例）」）。左の一覧は `buildTemplateList()` が `TEMPLATE_GROUPS` から作る
- **起動**: いちばん最後の `// ---- 起動 ----`（ここより前に置かない。理由は CLAUDE.md）

### 家具を1種類増やすとき

1. `furniture-catalog.ts` の `FurnitureKind` と `FURNITURE_DEFS` に足す（名前と標準の大きさ。部品で組む家具は `height` も）。デザインがあれば `FURNITURE_VARIANTS` にも足す。
2. いちばん簡単なのは、`furniture-more.ts` の `DEFS` に1行足して `moreFurnitureParts()` に `case` を書くこと（`FurnitureKind`・`FURNITURE_DEFS`・`PART_KINDS`・分類・検索の語に自動で入るので、1. と 4. はいらない）。前からある部品の家具は: `furniture-shapes.ts` の `PART_KINDS` に足し、`furnitureParts()` に `case` を書く（割合で書く `box`/`ellipse`/`ring`/`disc`/`sphere`、cm で書く `cm`、傾けた板の `slab`/`tilted`）。これだけで2Dも3Dもでき、真上から見た形が必ずそろう。いちばん低い部品は床（0）から、いちばん高い部品は高さちょうど（1）までにする（単体テストが確かめる。壁に掛ける物は `MOUNTED_PART_KINDS` に足す）。
3. 部品で組まない家具は、形のデータを `furniture-shapes.ts` に作り、2Dは `main.ts` の `drawFurnitureSymbol()`（塗りは `furnitureSymbolFill()`、デザインは `SYMBOL_VARIANTS`）、3Dは `furniture-models.ts` の `buildFurnitureModel()` に `case` を足す。
4. 左の一覧と検索: `FURNITURE_GROUPS`（どれか1つの分類の `kinds` に入れ、ほかの分類にも出すなら `also`）と `main.ts` の `SEARCH_KEYWORDS` に足す。
5. 確かめる: `npm test`（全種類を自動で調べる）、`npm run test:e2e`（全種類の大きさ・回転・反転・色）、`npm run compare -- 新しい種類`。
6. 説明を直す: README の家具の表と数（いまは定義が415種類。ペンの線 `paint` と画像 `image` は一覧に出さない）と、更新履歴。
7. 名前の訳: `src/i18n/dict-furniture.ts` に英語・韓国語・繁体字の名前を足す（`npm test` の `tests/i18n.test.mjs` が抜けを見つける）。

### 2Dの絵柄（`src/plan-style.ts`）の仕組み

- **筆・和風**: 描き先（canvas）を包んで、道すじを記録する。
  - 線は筆の形の多角形に作り直す（入り・揺れ・止めや払い・太い線のかすれ。`brushStrokeParts`）。同じ形の線は結果を控えて使い回す。
  - 筆圧の強弱は色合いの `swell`（筆・墨絵は 1、ほかは控えめ）。毛の束の部品ごとに墨の濃さを返し、入りは濃く、かすれる所は薄く塗る。`inkBleed` で線のまわりをにじませる（筆・墨絵だけ）。
  - 塗りは縁を少し波打たせ、和紙になじむ色にする。
  - 最後に和紙の模様を乗算で重ねる。
- **墨絵・古地図・黒板・水彩・クレヨン**: 筆と同じ描き先（`createBrushContext`）で、色合い（`BrushPalette`）だけを替える。
  - 黒板とクレヨンは線がところどころ途切れる（`grain`）。水彩は塗りの縁を濃くし（`washEdge`）、塗りにむらを重ねる（`texture: "bloom"`）。クレヨンは塗りに紙の目を残す（`texture: "tooth"`）。墨絵は床の模様の色を抜く（`patternGray`）。
  - 筆の仲間は、床の模様（木・草など）の上に紙や板の色を薄く重ねる（`patternVeil`。模様の色が浮かないように）。
- **ドット・レトロゲーム**: 画面と同じ細かさで描き、ドットごとに真ん中の1画素の色をとって縮め（GPU）、大きく映す（`drawPixelPlan()`）。
  - 細い線は、描くときにドットのます目に沿った1ドットの線にする。
  - 文字は控えておき、最後にぼかさずに描く。
  - レトロゲームは、縮めたドットを `retroColors()` で緑の4色にする（間の明るさはディザ。並びは間取りに合わせて動かす）。
- **鉛筆**: 線を、少しずつずれた何本かの細い線にする（`sketchLines`）。塗りは色鉛筆の薄い色に、濃さに合わせた斜線を重ねる。
- **マンガ**: 塗りを、色の濃さに合わせた網点のトーンにする（`toneLevel` → `toneTile`）。網点は間取りに貼り付け、45度に傾ける。
- **ポップ**: マンガと同じしくみで、色の網点（`halftoneTile`）と太い黒い線にする（`createPopContext`）。
- **設計図・ネオン・CAD・ホラー・コピー**: 形はそのままで、線・塗り・文字の色だけを置き換える（`createRecolorContext`）。ネオンは線の下に太い半透明の線を引いて光らせる。コピーは床の模様を描いてから色を抜く（`grayPattern`）。
- **入口と表**
  - `main.ts` の `drawWrappedPlan()` が、`styleContext()`（描き先を包む）で描いてから `styleFinish()`（紙の模様・縁の暗がり）を重ねる。ドットとレトロゲームだけは `drawPixelPlan()`（`isDotStyle()`）。
  - 線画（`planStyle`）と背景（`planBackground`、一覧は `PLAN_BACKGROUNDS`）は別々に選ぶ。地の色・方眼・仕上げは `planLook()`（= `lookStyle()`。背景が `auto` なら線画の絵柄）で決め、`StylePass.look` に持たせる。筆の仲間には地の色を `paper` で渡し、床の模様に重ねる色にする。
  - 絵柄ごとの地の色と方眼の色は `STYLE_LOOKS`、書体は `FONT_FAMILIES`、紙の模様は `PAPER_RECIPES`。
  - メニューの見本は、`refreshStyleThumbnails()` が開いているタブの分だけ、`drawStyleThumbnails()` で小さな部屋を描く（線画の見本はいまの背景で、背景の見本はいまの線画で。同じ組み合わせは描き直さない）。
- **絵柄を1つ足すとき**: `PlanStyle`・`PLAN_STYLES`（分類 `group` も）・`STYLE_LOOKS`・`FONT_FAMILIES` に足し、`styleContext()` と（紙の模様があれば）`styleFinish()` に分岐を足す。メニューの見本は自動で増える（見本の説明 `hint` は8文字まで）。`tests/plan-style.test.mjs` の絵柄の一覧と、`tests/editor.mjs` の `looks`（地の色と壁の見え方）にも足す。
- **全部に共通**
  - 選択のつまみなど操作用の印は、`deferOverlay()` であとから絵柄なしで描く。
  - 大きく拡大しても重くならないよう、画面の外は切り落としてから描く。
  - 描き直しは1回あたり、設計図・CAD・コピー・マンガ・ポップ・ネオン・ホラーで2〜5ms、鉛筆で10〜20ms、ドット・筆・墨絵・古地図・黒板・水彩・クレヨンで10〜30ms、レトロゲームで25〜35ms（標準は2〜3ms）。

### データと保存

- 間取りはブラウザの `localStorage` に保存する（キーは `madori-quick-3d-plan`）。
- 見ていた場所・表示の設定・絵柄などは `madori-quick-3d-view-state` ほか、`madori-quick-3d-…` のキーに保存する。
- サーバーには何も送らない（例外はご意見フォームと、訪問数の計測だけ）。
- JSON の形は README の「データモデル」。単位はセンチメートル。

---

## 8. テスト

| テスト | 何を確かめるか |
| --- | --- |
| `tests/furniture.test.mjs` | 全家具・全デザインの3D（寸法、頂点、材質、2Dとそろう形のデータ）、足跡・人の模型・破片など |
| `tests/plan-style.test.mjs` | 2Dの絵柄の部品（17種類の一覧と分類・地の色、書体、ドットの線、破線、筆の線、塗り、色、マンガのトーン、鉛筆の線、レトロゲームの4色、画面の外の切り落とし） |
| `tests/templates.test.mjs` | テンプレート153種類（分類、ドア・窓が壁の上にある、家具が部屋の中にあって壁を突き抜けない、部屋の名前が部屋に収まって家具に隠れない、家具どうしが重ならない、ドアの開く所と前後40cmに家具がない、壁で囲んだ部屋の上に屋根か上の階がある） |
| `tests/changelog.test.mjs` | 更新履歴の並び順と、README と同じか |
| `tests/startup-order.test.mjs` | `main.ts` の起動の順番（トップレベルの文が、後ろで宣言した値を読まないか。TDZ） |
| `tests/public-files.test.mjs` | 公開する固定のファイル（public/ のアイコン・robots.txt・Search Console の確認用・`_redirects` など）がそろっているか |
| `tests/colors.test.mjs` ほか | 色、壁の開口、建具、保存データの復旧 |
| `tests/editor.mjs`（E2E） | 実際のブラウザ（Windows では入っている Edge、ほかのOSでは Playwright の Chromium）で操作する。描く・選ぶ・動かす・元に戻す・保存・読み込み・全家具・人の模型・ペン・足跡・破片・絵柄（9種類とメニューの見本）・テンプレート・画像の書き出し・間取り専用版・フォーム・上のバーの幅（390〜1360px）。結果の画像は `.codex/regression/` |
| `tests/furniture-visual.mjs` | 3Dの家具の一覧画像（`.codex/furniture-quality/`）。目でも見る |

E2E は `PASS: …` の行が出れば、その項目は成功（2026-12-04 の時点で72本）。失敗すると止まって、理由が出る。

---

## 9. これまでの流れ（主な決定）

細かい変更の一覧は README の「更新履歴」（アプリの左の欄と同じ）。ここには、決めたことと、その理由を残す。

- **2026-06-27**: 最初の版。2Dで描くと3Dになる。
- **2026-07-10**
  - 白黒の図面風の2D、複数の階、屋根、色を入れた。
  - α版として公開した。
- **2026-07-12**
  - Cloudflare Pages で公開した。
  - 利用条件を決めた: 商用も含めて無料。公開・配布するときはクレジット表記が必須。
- **2026-09-25**: 2Dの記号から文字を外した（上の「守ること」）。テキストツールを入れた。
- **2026-09-29**: 2Dと3Dを必ず一致させることにした（上の「守ること」）。
- **2026-10-02**
  - 地下・階数の上限なし、カラーコード、事件・調査の印を入れた。
  - PL/GM の分け方は作ったが、本番に出す前に外した。
  - 間取り専用版（/plan/）を作った。
  - お知らせを上のバーの文の所に移した（「お知らせは圧迫しないように」）。
  - 足跡の道すじ、人の模型（関節・立つ・デッサン人形風）、ペンを入れた。
- **2026-10-03**
  - 問い合わせを Google フォームにした（使用環境を自動で入れる）。
  - メールアドレスをサイトから消した。
  - 画像付きのフォームを足した（ログインが必要。画像の添付には Google アカウントが要るため）。
  - クレジットのコピー、破片（なぞってまく）を入れた。
- **2026-10-04**: 2Dの絵柄（ドット・筆と和風）を入れた。更新履歴を作った（「もっとむかしの物も」と言われ、古い分も細かく）。
- **2026-10-05**: 点検で、上のバーのボタンがつぶれる不具合を直した。E2E で幅ごとに確かめるようにした。
- **2026-10-07**: テンプレート「サンプル（作例）」を、新しい二階建ての作例に差し替えた。
- **2026-10-08**: 創作向けの紹介サイト「3D人」への情報提供の文を作った（下の付録）。送ったかどうかは、この時点では分からない。
- **2026-10-09**
  - この引き継ぎを書いた（「パソコン壊れてもいいようにしっかり引き継ぎ書き込んで」）。
  - テンプレートを27種類にした（「テンプレ27種（家/病院/洋館/など）」）。住まい・屋敷と宿・お店・施設・屋外とそのほかの5つに分けた。部屋の名前（テンプレートの部屋の名前は付けてよい）が家具に隠れないかをテストで確かめる。
  - 2Dの絵柄を6種類足して9種類にした（「描画スタイルを他にも作れ」）。メニューは、それぞれの絵柄で描いた見本を並べる形にした。
- **2026-10-10**: 「テンプレートは複数階がありそうなものは複数階も作れ」で、旅館・ホテル・病院・学校・図書館・警察署・美術館・城に上の階を足した（ホテル・学校は3階）。上の階へ続く階段は同じ場所に置き、いちばん上の階に屋根を載せる（`tests/templates.test.mjs` が確かめる）。2階の下にならない部分には、1階に屋根を載せる（図書館・城）。
- **2026-10-21**: 「こういうのの太さ変えれない？」「https://kumachansteps.github.io/trpg-web-tools/tools/indoor-map-maker/ のいい機能を全部」「絵柄に普通のモノクロ」「この階を複製」「部屋名の表示切替」「方眼の大きさ」「任意の画像取り込み」で。参考サイトの絵やコードは使わず、機能だけを自分で作る。
  - 壁の厚み: 壁に `thickness`（`wall-styles.ts` の `wallStyleWithThickness`・`WALL_THICKNESS_RANGE`。種類の標準と同じなら持たない。フェンス・竹垣は変えられない）。`main.ts` の `wallInfoOf` を2D・3D・当たり判定で使う。厚くしたふつうの壁は、3Dも2D（線の角が四角）と同じく端を厚みの半分伸ばす（`addStraightWall3d` の `extendStart`・`extendEnd`）。石垣・生け垣は厚みを自由な形の幅（`brush`）にする。
  - 表示メニュー（`#viewMenu`、`setupViewMenu`・`displaySettings`、`viewState.display`）: 部屋名（`hideRoomNames` を設定から決める。書き出し・見本は一時的に上書き）、部屋の広さ（`roomDetailLines`・`roomAreaText`。1帖=1.62㎡）、方眼の表示と大きさ（`gridStep`。決めた大きさは部屋の上にも `overGridColors` で重ねる）。書き出しは `gridAlignedBounds` で画像の端を方眼に合わせ、`imageExportSettings.cell` で1マスの px、`transparent`・`copyPlanImage`（クリップボード）。
  - 階の複製 `duplicateActiveFloor`（タブの右の `.floor-tab-duplicate`）。最前面・最背面 `moveEntityOrder`。キー `[` `]`・`G`・`0`・`+` `-`・Ctrl+S（`handleKeyDown`）。テンプレートの検索 `applyTemplateSearch` と、家具なし `structureOnly`（階段と自由な形は残す）。
  - モノクロ: 2Dは `plan-style.ts` の `MONO`（`createRecolorContext` で明るさだけ残す）、3Dは `three-style.ts` の `mono` の枝。
  - 画像の取り込み: 家具の種類 `image`（一覧には出さない）。`image`（data URL。`imageFileToDataUrl` で長い辺1600pxまでに縮め、WebP か JPEG）と `opacity`。2Dは `drawImageItem`、3Dは `furniture-models.ts` の床の板に `applyImageTexture` で貼る。読み込みは `loadedImage`（読めたら2Dと3Dを描き直す）。`#imageImportButton` と、2Dへのドラッグ＆ドロップ（`setupImageImport`）。履歴が画像の文字列を何十も持たないよう、`cloneState`・`cloneEntity` は JSON を通さず、文字列を共有して写す（`deepCopy`）。
  - 一覧の家具の絵: `addPaletteThumbs`（欄を開いたときに `drawSymbolPreview` で30pxの絵）。
  - サイト名と説明: `index.html` の JSON-LD の `alternateName` からドメインを外し、説明を創作向け（漫画・イラストの背景資料、小説やゲームの舞台、TRPGのマップ）にした。Google の表示が変わるのは、次に読みに来たとき（Search Console の URL 検査で早められる）。
  - E2E は `tests/map-tools-editor.mjs`（`--map-tools-only`）。
  - 参考サイトにある家具・小物を、絵は使わずに自分で部品から組んで248種類足した（`src/furniture-more.ts`。分類を8つ足し、ほかの分類の終わりにも足した）。部品の決まり（範囲の中・床から高さちょうど・描く回数24まで）は前からの家具の単体テストが全種類を確かめる。手前（正面）は y が正。ふたや天板で上から何もかもが隠れる物は、天板を奥へ寄せて正面の扉を見せる・天井を枠だけにする・上に機械やファンを載せる、などで上から見て分かるようにした。
  - 対応言語 JP・EN・KR・繁中（「対応言語もJP | EN | KR | 繁中」）: `src/i18n.ts` と `src/i18n/`（コードの地図を見る）。上のバーの `#languageSelect`。テンプレートの部屋の名前は `makeTemplate` の `localizePlanNames` でその言語にする（作った後は利用者の名前として扱う）。更新履歴は日本語以外では `en` の文。日本語以外では上のバーのお知らせを出さない（ボタンの文字が長く、入らないため）。E2E は `tests/i18n-editor.mjs`（`--languages-only`）。訳は Claude が書いた（機械翻訳サービスは使っていない）。
  - 参考サイトの残りの機能（2026-10-21 の後半）: 壁ぎわの家具は背を壁に向けて付く（`placeFurnitureAt` → `snapFurnitureToWall`。置いたばかりの家具を動かす間も付け直す。付けない種類は `snapsToWall`。Alt で付けない）。部屋を選択ツールで動かすと中身も動く（`handlePointerDown` で `roomContentIds` を `drag.origins` に入れる。屋根は、この階に付いていて部屋の外枠を120cm広げた中に収まる物。Alt で部屋だけ）。部屋を1つ消すとき（Delete・削除ツール・3Dの削除）は `removeWithContents` が中身も消すかを `confirm` で聞く。削除ツールのドラッグ（`dragMode` の `erase`、消した物は `drag.erased`、離したときに1回だけ `commitState`。消すのは `isDragErasable` の家具・文字・ドア・窓だけ）。扉の種類 `opening`（戸のない開口。3Dは空のグループ、2Dは選んだときだけ点線）。ナイトモード（`styles.css` の `:root[data-theme="dark"]` で色の変数を変える。`setupThemeToggle`、`madori-quick-3d-theme`、`index.html` の先頭で描く前に付ける。3Dは `DARK_BACKGROUND` と暗い方眼。`threeSceneSignature` に入れて作り直す。2Dの紙 `#planCanvas` は白のまま）。間取りの名前 `PlanState.name`（`planName` で60文字まで。「表示」の `#planNameInput`。書き出すファイルの名前 `fileBaseName`）。文字の太字 `TextLabel.bold`。ドア・窓のツールで壁をクリックすると置く（`placeOpeningOnWall`。壁の上の線は `wall-snap.ts` の `openingOnWall`。幅は `DOOR_WIDTHS` など。開き戸は押した側に開くよう `flip`。ドア・窓の上のクリックは選ぶ）。Space＋ドラッグと中ボタンのドラッグでも2Dの画面を動かす（`setupSpacePan`。Space はマウスが2Dの上にあるときだけ）。開き戸の吊元の反転 `flipDoorHinge`（両端を入れ替えて `flip` も反転し、開く側を変えない）。階の名前 `Floor.label`（タブのダブルクリックで `renameFloor`。出すのは `floorTitle`。`name` は並びから決まるいつもの名前のまま。組み合わせは `name` で階を合わせる）。3Dの移動モードで部屋を動かすときも中身を一緒に動かす（`beginThreeMove`）。上のバーのお知らせは1600px以上（ボタンが増えたため）。E2E は `tests/room-tools-editor.mjs`（`--room-tools-only`）と `tests/plan-extras-editor.mjs`（`--extras-only`）。PL/GM の分け方・隠し手がかり・部屋の型（名前付きの部屋の見本）は入れていない（決まり 3・4）。
  - 机にのせる小物（`small`: メモ・鍵・携帯電話・ノートPCなど）は、3Dでは下にある家具の上にのせる（`main.ts` の `smallItemLift`・`liftSmallItems`。2Dは変わらない。人・怪物・ラグ・血などは台にしない `NO_SUPPORT_KINDS`）。
  - マージの後（同じ日）: 「ダブルクリックで選択できるのをもう少しわかりやすく」「リアルだと一部の色が反映されない」「選択中の項目は2Dのマップの方にも」「一部幅が選択できないものがある」「（壁の一覧が）みずらい」「（ドア・窓にも）画像を」「シャンデリアとか天井に付けるもの」「壊れた壁とか壁の穴」で:
    - 3Dのマウスを乗せた家具・ドア・窓に薄い枠（`scene` に足す `BoxHelper`。`planGroup` には入れないので選ぶ当たりにならない）と、マウスのそばの案内 `#threeHoverTip`（`queueThreeHover` → `updateThreeHover`。1コマに1回だけ当たりを調べる。1回クリックしたときは `is-nudge` で青く）。作り直しと選択の枠を直すときに `clearThreeHover`。
    - 色: 部品で組む家具で色を変えられる材質がない物は、いちばん大きく見える材質に色を付ける（`furniture-shapes.ts` の `tintedPartMaterials`。2Dの `drawFurnitureSymbol` と3Dの `buildFurnitureModel` が同じ結果を使う）。透ける材質（スライムなど）も色が付く（`Model.glass` の `tintable`）。リアルでは、利用者の色を付けた材質（`userData.tinted`）が金属なら、塗った金属 `lacquer` にする（`realMaterialKind` の `painted`。金属のままだと映り込みが暗く、色がほとんど見えなかった）。線路の枕木も色が付く。
    - 幅: 家具の幅・奥行の欄は 20cm に丸めていた（`snap`）のをやめ、0.1cm 単位・最小 `MIN_FURNITURE_SIZE`（1cm）。角のハンドルは `furnitureResizeStep`（20cm 未満は1cm、1m 未満は5cm、ほかは方眼の20cm）。選んだドア・窓の「長さ」は「幅」と出す。ドア・窓のツールでは、選択中の欄で置く幅（`openingWidths`。種類ごと。選んだドア・窓の幅を変えても覚える）。
    - 一覧の壁・ドア・窓のボタンに2Dの記号の絵（`addPaletteThumbs` → `drawWallStyleThumb`・`drawOpeningThumb`。共通の `drawPlanThumb` が `ctx` を差し替えて2Dと同じ関数で描く）。壁の見本は厚みが絵の高さの半分になる大きさ。ナイトモードでは絵を白地にする。
    - 天井に付ける物13種類（分類 `ceiling`「天井（照明など）」、どれも `mounted` で高さ260cm = 天井）。
    - 壊れた壁: 扉の種類 `hole`（壁の大穴。床から2mまで切る）と `broken`（崩れ落ちた壁。60cmから上を切る）。`wallSections` が `range` を付けて切り、3Dは `opening-models.ts` の `buildBrokenWall`（切った所を、ぎざぎざの穴を残して `ExtrudeGeometry` で埋め、かけらの箱を置く）。色・厚み・高さ・材質の名前は、付いている壁（`hostWallOf`）から `brokenWallOptions` で渡す。2Dは `drawBrokenWall2d`（大穴は床から1mの高さで切った形 `brokenHoleEdges`、崩れ落ちた壁は細い帯とぎざぎざの線。かけらは3Dと同じ `brokenRubble`）。一覧の「建物の部分・工事」にも出す（`MORE_GROUPS` の `doorStyles`）。前からある「崩れた壁」「壁の穴」（壁に重ねる家具）は残した。
    - 「選択中」の欄を2Dの上にも出す（`placePropertiesPanel`。`updatePropertiesPanel` は `renderPropertiesPanel` の後に呼ぶ）。物を選んでいて、2Dが見えていて、761px 以上の幅のときだけ、`#propertiesPanel` の要素そのものを `#planSelectionBody` へ移す（同じ id のまま。テストもそのまま探せる）。左の欄には `#propertiesAway`。動かしていなければ選んだ物と反対の側に寄せ（`selectionPanelFor`）、つまみのドラッグで動かす・たたむ（`madori-quick-3d-selection-panel`）。表示のメニューの `#selectionOnPlanInput`・欄のボタンで左の欄だけに戻す（`madori-quick-3d-selection-on-plan`）。E2E の `open()` はこれを切って始める（地図の上の欄がクリックの邪魔をしないように）。確かめるのは `tests/ui-extras-editor.mjs`（`--ui-extras-only`）。
    - 2026-10-22: 「崩れ落ちたものはあらゆる壁系に」「壁の中にもいれろ（被りも可）」で、壊れた壁を壁のすべての種類に合わせた。切る高さは壁の高さから決める（`brokenCutRange`。低い壁は高さの半分ほどまで崩れる）。ふつうの箱の壁（コンクリート・レンガ・ブロック塀・板塀・土塀）は、その色と材質の名前で崩れたふちを埋める。ガラスは透けるガラス（`wallKind: "glass"`）。石垣・生け垣・竹垣・フェンス（`wallKind: "free"`）は、`addWall3d` が崩れた所を `brokenFreeWallPieces` で短い区切りにし、崩れたふちの高さ（`brokenTopAt`）で段々に作る（開口の側では埋めない）。2Dは、残った壁をその壁の描き方（`drawWallBody2d`）で描き、ぎざぎざの線は白い縁つき。切る幅は開口の両端に5cmずつ（`BROKEN_CUT_MARGIN`、`wallSections` と同じ）。一覧の「壁」に、壁の大穴・崩れ落ちた壁と、壁に重ねるヒビ・崩れた壁・壁の穴も並べた（建具・建物の部分の欄と重ねて出す）。E2E は `ui-extras-editor.mjs` の最後（`topAt` で、生け垣の崩れた所が低いかを見る）。
    - 2026-10-22（その2）: 「ちゃんと形も大穴っぽく」「竹垣とかに大穴が反映されない」で、大穴の形を `brokenHolePolygon`（楕円をもとに、とがった所とへこんだ所が交互、ところどころ外へ深く割れる。床の上と上の方に壁が残る）にし、3Dは切り抜いた四角（`brokenWallOutline`）から穴を `THREE.Path` で抜き、両面にひび（`brokenHoleCracks`、細い溝を1つにまとめた "crack"）。竹垣など自由な形の壁は、`brokenFreeWallPieces` が穴の下と上（`brokenHoleSpan`）を短い区切りで作る（上の所は `addFurniture3d` の `lift` で持ち上げ、フェンス・竹垣の柱は `postless` で立てない。自由な形は10cmより低く作れないので、薄い所は10cm）。2Dの大穴は、どの壁も1m（低い壁は穴の真ん中）の高さで切った形。
    - 2026-10-22（その3）: 「テンプレートの学校とかの階段の向きがおかしい」で、全テンプレートの階段（32本）の上り口と上り切った所の前の床を調べ、15個のテンプレートの階段の向き・位置を直した（学校・旅館・ホテルの折り返し階段は踊り場を奥に、ガレージハウスの2階はLDKとつなげたリビング階段、ロッジは玄関に折り返し階段など）。決まりは `tests/templates.test.mjs` の最後（その階の上り口の前と、上の階の上り切った所の前に、壁・家具にふさがれない床が75cm以上）。直階段は縦なら南から北へ、横なら西から東へ上る（回転・反転で変わる）。折り返し階段は、上り口も上り切った所も南の端。
    - 2026-10-22（その4）: 「（検索結果に）間取りクイック3D と書け、説明もクリエイター向けに」で、`index.html` の説明（description・og・twitter・JSON-LD）をクリエイター向けにし、JSON-LD に WebApplication を足した。見出し `h1` はアプリの名前だけにして、α版の印は外に並べた（`.brand-title`）。検索結果のサイト名（ドメインの所）は WebSite の構造化データの `name` などから Google が決めるので、変わるのは Google が読み直した後（Search Console の URL 検査で「インデックス登録をリクエスト」すると早まる）。
    - 2026-10-22（その5）: 「スマホの表示ページを使いやすく」で、幅760px以下の画面を作り直した（`styles.css` の `@media (max-width: 760px)`。前はページが縦に4000px以上のび、道具の欄の下に地図があった）。画面の高さ（`100dvh`）に収め、2D・3Dの欄だけを並べる（同時表示は上が2D・下が3D。境目の比 `--plan-fr` はそのまま使う）。道具の欄は `.workspace` の中に重ねる引き出し（`position: absolute`）で、はじめは閉じる（`applySavedDisplaySettings`）。指で道具・家具・テンプレートを選ぶと閉じ、うしろの幕（`.workspace::before`）を押しても閉じる（`setupPhoneLayout`。マウスのクリックでは閉じない＝広い画面からスマホの幅にしたテストはそのまま）。上のバーは1行で、書き出し〜言語は `#topMore`（広い画面では `display: contents` で今までどおり並ぶ）を `#topMoreButton`（…）で開く。選んだ物の欄は、スマホではどの表示でも `#planSelection` を下から出る欄にする（`.workspace` に移して、3Dだけの表示でも出す）。3Dの設定の欄は見出しの行を隠して小さく。お知らせの文は使い方の案内にした。E2E は `tests/editor.mjs` のスマホの所（閉じて始まる・ページが画面に収まる・指で選ぶと閉じる・タップで置く・下の欄・「…」）。
    - 2026-10-23: 「スマホ版の改善をした旨を書け スマホで」で、スマホ・タブレットで出る上のお知らせ（`#mobileNotice`。閉じてもその訪問の間だけ消える）を「お知らせ：スマホ版を使いやすくしました。」で始め、≡（道具・家具）と …（書き出しなど）の場所を書いた。お知らせが長くなって画面の動く時間が少し変わり、スマホの E2E が2か所で落ちるようになったので直した（タップのあとのクリックは少し遅れて届くので「…」の開け閉めは `waitFor` で待つ。椅子を置いた直後は置く道具のままなので、選択を外すのは Esc を2回）。
    - 2026-10-23（その2）: 「PCでもお知らせ出せ」で、`#mobileNotice` に PC向けの短い文（`.notice-desktop`）を足した（スマホ・タブレットは `.notice-phone`）。PCでは閉じるまで出し、閉じたら `data-news` の値を localStorage（`madori-quick-3d-news-closed`）に覚えて、次のお知らせまで出さない。次のお知らせを出すときは、文と `data-news` を変える。E2E は `open()` で閉じたことにしておき（画面の大きさを変えない）、はじめの所で PC のお知らせを確かめる。
    - 2026-10-23（その3）: 「2dの方がスマホだと選択できない」で、2つ直した。(1) 家具・文字・ドア・窓を置く道具のまま物をタップすると、選ばずにもう1つ重ねて置いていた（PCは Esc か選択ツールで戻す）ので、スマホで指で1つ置いたら選択ツールに戻す（`handlePointerUp` の最後）。(2) 下から出る選択中の欄が2Dの下半分を隠して、その下の物をタップできなかったので、スマホでは選び直すたびに見出しの行だけにたたんで出し、見出しを押すと開く（`phoneSheetOpen`。覚えない）。
    - 2026-10-24: 「間取りの移動とか家具の大きさとかが一切できない スマホ」で、`#planCanvas` に `touch-action: none` を付けた（なかったので、指のドラッグはブラウザのスクロール・拡大になり、すぐ pointercancel で取り消されていた。タップだけのE2Eでは見つからなかった）。かわりに指の操作を main.ts の「2Dのタッチ」で決める: 選択ツールの1本指は、選んでいる物（とつまみ）ならいつもどおり動かす・大きさを変える、選んでいない物や何もない所はドラッグで地図を動かし、タップ（10px以内）なら離したときに選ぶ（部屋が地図の大半をおおうので、なぞるたびに部屋が動かないように）。2本指はつまんで拡大・縮小と地図の移動（`planTouches`・`planPinch`。2本目の指が来たら1本目の操作は `cancelPlanDrag` でやめる）。選択ツールの案内は、指の機器（`pointer: coarse`）では指での使い方を出す。E2E はスマホの所で、CDP の `Input.dispatchTouchEvent` で指のドラッグとつまむ操作を確かめる。
    - 2026-10-24（その2）: 「お知らせは邪魔にならない同じ場所がいい」で、画面の上の黄色い帯（`#mobileNotice`。スマホの使い方の案内と、PCのお知らせ）をなくし、お知らせは上のバーの文（`#topNote`）にまとめた。`#newsNote`（新しいお知らせ。閉じたら `data-news` の値を `madori-quick-3d-news-closed` に覚える）→ `#editionNote`（間取り専用版。本体だけ）→ `#alphaNote`（開発中の注意書き）の順に1つずつ出す（`setupTopNote`。いま出している物は `#topNote` の `data-showing`）。広い画面は今までどおり幅1600px以上・日本語だけで、画面の高さは使わない。スマホ（760px以下）は `.brand` を `display: contents` にして、文を上のバーの2段目（`order: 3; flex-basis: 100%`）に1つ出す（どの言語でも。注意書きは出さない）。上のバーが高くなるので、「…」のメニューと画像のメニューは、開くときに上のバーの下の位置を測って `--phone-menu-top` で出す。スマホ・タブレットの見分け（`isMobileOrTabletDevice`）は、使う所がなくなったので消した。次のお知らせを出すときは、`#newsNote` の文と `data-news` を変え、`src/i18n/dict-ui.ts` に訳を足す。
    - 2026-10-25: 「前に黄色い帯を×で消したPCでも出せ」で、`data-news` を `2026-10-25-top-bar` に変えた（黄色い帯のときと同じ `2026-10-23-phone` のままだと、帯を消した人には上のバーにも出なかった）。
    - 2026-10-25（その2）: スマホで「ナイトモードの表記がおかしい」「ここに戻すが働かない」「選択中の中身が表示されない」。ナイトモードのボタンは `.icon-button`（`inline-grid`）なので、「…」の中では絵と文字が縦に積まれていた → `.top-more .theme-toggle` を `inline-flex` に。選択中の欄は、スマホでは `selectionOnPlan` を見ずにいつも下の欄に出していたので、引き出しの「ここに戻す」（`setSelectionOnPlan(false)`）が効かず、引き出しの「選択中」には「2Dの上に出ています」としか出なかった（下の欄は引き出しのうしろの幕に隠れる）→ `placePropertiesPanel` で、スマホは引き出しを開いている間は引き出しの中（`#propertiesHome`）に出し、閉じたら下の欄に出す。スマホでも「表示」の「選択中の欄を2Dの上にも出す」を見る（切ると引き出しの中だけ）。`setPanelHidden` は開け閉めのたびに置き場所を決め直し、選んだ物があるときに開いたら「選択中」まで送る。たたんだ下の欄の見出しには「タップで開く」（`.plan-selection-tap`）。E2E のスマホの所は、はじめに選択中の欄の設定を入れ直す（`open()` は切っているため）。
    - 2026-10-25（その3）: 「（階段の）下の厚いのをなくせるように」「（学校の写真のような）下がない階段をデフォルトに」で、3Dの直階段・折り返し階段の標準を、段の形の下に斜めの板（厚み `STAIR_SLAB` 0.15 m）を付けて下をあけた形にした（`furniture-models.ts` の `stairFlightBody`。横から見た形を `THREE.Shape` で作って幅の分だけ押し出し、上る向きへ回す。床から上る流れは床より下を切る）。折り返し階段は、踊り場を厚み 0.2 m の板にして、2つ目の流れは踊り場の高さから上る。前の形（段ごとに床から積んだ箱で、下が床まで詰まる）は、家具の `solid: true`（設定の「階段の下を埋める」。らせん階段にはない。`hasStairBase`）で残した。真上から見た形は変わらない（`npm run compare -- stairs,stairsU`）。テストは `tests/furniture.test.mjs`（上の方の下に何もないか・埋めた形は床まであるか）と `tests/stairs-editor.mjs` の最後（設定が保存され、らせん階段には出ない）。
    - 壁や天井に付く物（`mounted`）は、上から見た大きさを保つ見えない板（`reserveFootprint`）を床ではなく物の下の端に置く（床にあると、3Dで真下の床を押したときにその物が選ばれていた）。
    - 「PHPの脆弱性大丈夫？」には、PHP を使っていない（静的なサイトで、`.php` は1つもない）と答えた。
- **2026-11-04**: 「家具・設備の順番もっと考えて」で、`PALETTE_ORDER` を、よく使う順のまま近いものが隣に来るようにした（壁 → 建具 → 室内の家具 → 建物の部材（階段・床・屋根・建物の部分）→ なぞって形を決める・屋外 → 和風・神社寺 → 施設 → 人とコマ → 街と乗り物 → 設備・産業 → 創作 → 図形の壁）。「壁は一段上かな」で壁を建具より上（いちばん上）にした（壁を引いてから建具を入れる順）。`tests/furniture-groups.test.mjs` がこの並びの決まりを確かめる。「線路の幅固定にすんな」で、線路も幅を変えられるようにした（`free-shapes.ts` の `railwayMetrics`: 道床の幅に合わせて、レールの間・枕木・レールを同じ割合で伸び縮み。2Dも3Dもこれを使う）。デモ動画（約2分）を `.codex/demo-video.mjs` で録った（実際の画面を Playwright で動かして録画。MP4 にするには winget の ffmpeg）。
- **2026-11-15**: 「変なのないか見直せ」「テンプレとか2dとか3dとかに改善点ないかみて」「google 検索が相変わらずクラウドフレア」「このあたりに2d専用サイト貼れないかな」で:
  - 上のバーの表示の切り替えの左に、間取り専用版を開くボタン `#planEditionLink` を足した。足したら幅が足りなくなり、調べると前から1040〜1270px でアプリの名前がボタンの下に潜っていたので、上のバーの詰め方を、測って決める `fitTopbar` にした（上の「気をつけること」）。
  - 11-04 の線路の幅で、選ぶ当たり・ペンの太さ（`main.ts` の `freeBandWidth`）が300cm のままだったのを直した。
  - Google のサイト名: `alternateName` にサブドメインを戻し、サイトマップの日付をビルドで入れるようにした（下の「気をつけること」）。
  - 全153テンプレートを一覧画像（`.codex/template-gallery.mjs`）で見直した。実行時のエラーは0件。入口のない物を `.codex/door-check.mjs` で探し、本当になかった「魔法学校」に正面玄関（両開き）を付けた（ほかに出た物は、石・コンクリート・デッキの床の屋外に出るドア、教室など建物の一部だけの間取り、乗り物、地下で、問題なし）。迷宮・地下牢は、3Dで屋根が迷路や部屋の上をふさぐが、2026-10-19 に「屋根のない部屋は直す」と決めているので、そのままにした（3Dの「屋根」で隠せる。屋根なしにするかはユーザーに聞く）。
  - E2E が途中で落ちる（EBUSY）のを直した（`vite.config.ts` が `.codex/` を見張らない）。
  - （マージのあと）「階を簡単に入れ替えられるように」で、階の並べ替え（`main.ts` の `moveFloor`）。階のタブのドラッグ（`startFloorTabDrag`・`moveFloorTabDrag`・`endFloorTabDrag`。マウスとペンだけ。指は欄の横スクロールと区別しにくいのでボタン）、編集中の階をとなりと入れ替える「＜」「＞」（`data-floor-move`）、Shift+[ / Shift+]（日本語・英語のキーボードでは `{` `}` になる）。地下の数（`basements`）はそのままで、1F・B1F の名前は位置で付け直す。付けた名前・中の物・3Dで隠した階（`hiddenFloorIds` は id で持つ）は階と一緒に動く。屋根は `floorId` でその階に付いて動くが、**いちばん上の階の屋根だけは、並べ替えたあとのいちばん上の階に載せ替える**（1Fと2Fを入れ替えても建物の屋根が真ん中に挟まらないように。上に階を足してから下へ動かすときも、元の屋根が上に残る）。この決まりのため、いちばん上へ動かした階を手で戻すと、その階に付いていた屋根も上に残る（元に戻すなら正確に戻る）。床の穴（階段の吹き抜け）は作り直さない（保存済みのプランには生成処理をかけない）。
  - 2Dの欄が狭いと（同時表示の1366pxなど）、前から階のタブの右の「×」が欄の外に出て押せなかった。入りきらないとき（ボタンが欄の外に出る・階のタブがタブ2つ分の幅しかない）は、`fitPlanBar` が `#floorTabs` に `data-compact` を付け、地下の追加・複製・入れ替え・削除（`.floor-tab-extra`）をしまって「…」（`.floor-tab-more`）のメニュー（`openFloorMenu`。2Dの欄のバーははみ出しを隠すので、メニューは `body` に置く `position: fixed`）にまとめる。「＋」（上の階を追加）と階のタブは残す。
  - **保存データの読み込みの不具合**（2026-10-21〜11-15）: `let state = loadInitialState()` が、後ろで宣言した `MAX_FLOOR_LABEL`・`MAX_PLAN_NAME`・`IMAGE_DATA_URL`・`MAX_IMAGE_DATA` を読んで止まり（TDZ）、名前を付けた階・間取りのある保存データは開き直すと丸ごと読み込めず（「保存データが壊れていた」と出て空の間取り）、取り込んだ画像は消えていた。E2E は名前を付けたまま開き直していなかったので気づけなかった。4つの値を `let state` の前に移し、`tests/startup-order.test.mjs`（TypeScript で main.ts を読み、トップレベルの文がその場で呼ぶ関数をたどって、後ろで宣言した const / let を読んでいないかを見る。関数の名前を書いただけの所は数えない）で見張る。そのとき退避された元データ（`madori-quick-3d-plan-recovery-<時刻>-…`）のうち、いまは読み込めるいちばん新しい物を、開いたときのお知らせ（`offerRecoveredBackup`。「この間取りを開く」で `replaceState`、元に戻すで戻せる）で開けるようにした。開くか閉じた物は `madori-quick-3d-recovery-seen` に覚えて次から出さない（退避した元データは消さない）。
- **2026-11-18**: 「変なのないかチェック」で、上の消えたファイルを見つけて戻した。「マージ」で 11-15 の分を本番に出したあと、本番で階のタブのドラッグを試すと、幅の広いタブ（B1F・名前を付けた階）をいちばん端へ動かせなかった（ずらしたタブの真ん中と、ほかのタブの真ん中で比べていて、端まで寄せても端のタブの真ん中を越えられなかった）。進む側の端がほかのタブの真ん中を越えたら入れ替えるようにし、E2E に幅の広いタブを両端へ動かす確かめを足した（前の E2E は、端のタブがたまたま幅の広い名前付きの階だったので通っていた）。
- **2026-11-23**: 「回転したときに当たり判定が回転しない直せ」で、家具の大きさを変えるつまみ（`boxCorners`。`drawResizeHandles` と `getCornerHit` の両方が使う）を、回したあとの角にした。家具は90°回しても縦横を入れ替えず `rotation` だけを変えるので、前は回した家具ならどれも（90°でも）つまみが回す前の四角の角に出ていた。しかも `hitTest` は選んでいない家具でも角を先に調べるので、回した家具のまわりの何もない所を押すと、その家具をつかんでいた（体の当たりは前から回したあとの形）。回した家具の大きさは `resizeRotatedFurniture` が家具の向きに沿って変え、つかんだ角の向かいの角を動かさない（回していない家具は前のまま、角を間取りの目盛りに合わせる）。`getEntitiesBounds`（全体表示・画像の書き出し）も、家具は `entityBox`（回したあとの形の範囲）にした。E2E は `tests/rotation-editor.mjs`。 同じ日、E2E の絵柄の「壁が地より目立つ」（`tests/editor.mjs`）が鉛筆で1回落ちた。描き方は前と1画素も変わっておらず（直す前と後で同じ画素）、鉛筆の壁は2本の線なので、壁の真ん中の1点だけを見ると線の間のすき間に当たっていた。壁の線のまわり ±3cm でいちばん目立つ所を見るようにした。
- **2026-11-24**: 「改善点探せ」で、実際に動かして探した（`.codex/i18n-sweep.mjs`: 英・韓・繁中で物を1つずつ選び、メニューを開いて日本語の残りを探す。繁中は漢字が日本語と同じなので、かなだけで見る。`.codex/layout-shots.mjs`・`.codex/tablet-scroll.mjs`: よくある画面の大きさ。`.codex/load-timing.mjs`: 本番の開く速さ。`.codex/console-sweep.mjs`: 操作したときの警告）。直したこと: (1) 訳の型（`src/i18n.ts` の `useDictionary`）は値が1文字以上のときしか当てはまらず、最後の値が空になる文（「23件選択中」のあとの「（固定 2件）」、床ツールの案内のあとのドラッグの説明）は、訳せる所だけ訳した日本語の混じった文になっていた。最後の値だけ空でもよいことにした（完全に一致する訳が先に使われるので「部屋{0}」が「部屋」に当たっても困らない）。(2) 縦並び（`styles.css` の `@media (max-width: 1180px)`）は2Dを420px・3Dを360pxより小さくしなかったので、高さ845pxより低い画面（1024×768、1440×900 を125%表示の 1152×720 など）でページごと縦にはみ出し、3Dの下が切れていた（3Dの上のホイールは3Dの拡大なので、下へ送りにくい）。最低を240px・200pxにした。(3) 自動保存の失敗（`persistState` の catch。容量は Edge で約524万文字。画像を多く取り込むと超える）は、上の小さな文字が変わるだけで、狭い画面ではアプリの名前ごと隠れていた。`#saveFailNotice`（書き出しのボタン付き）を出す。閉じたら次に保存できるまでは出さない。(4) 回した文字の範囲（`entityBox`・`getEntitiesBounds`）を回したあとの形にした（家具は 11-23 に同じことをした）。(5) `public/_headers` で `/assets/*` を1年 immutable にした（Cloudflare Pages の既定は毎回問い合わせ。名前に中身の印が入るので安全。GitHub Pages は読まない）。見つけたが直していないこと: Shift+R（15°）は、部屋・四角い屋根・楕円・まとめて選んだ物では90°回る（部屋は輪郭の点を回せば斜めにできる。楕円は回す角度を持っていない）。Permissions-Policy の警告2つ（Cloudflare が付ける応答ヘッダーの、Edge が知らない項目。害なし）。本番の訪問数の計測（static.cloudflareinsights.com）は、このPCのネットワークでは止められている（ERR_ADDRESS_INVALID。サイトの不具合ではない）。本体のプログラムは 2.1MB（圧縮して約550KB。three.js を含む）で、間取り専用版も同じ物を読む。
- **2026-12-04**: 「3dで一人称視点で歩けるみたいなモードを」で、3Dの上に「歩く」を足した（`src/walk.ts` と `main.ts` の「3D: 歩いて見る」）。ドラッグで見回し、床を押すとそこへ歩き、WASD・矢印キーでも歩ける。壁は通り抜けず（当たりは壁のメッシュへの光線。ドアの所は壁に穴があるので通れる）、目の高さ（床に座る〜天井の近く）と画角を変えられ、2Dに歩いている所と向き・写る広さの印を出す。歩き始める所は、回転の中心がある部屋の真ん中（はじめは画面の真ん中の光線が床に当たる所にしたが、斜めに見下ろしていると家の奥の壁ぎわになり、壁しか写らなかった）。E2E は `tests/walk-editor.mjs`（`--walk-only`）。
  - 同じ日の「AI特有の丸い角ね そのあたりのAIぽさ消せない」で、画面の角の丸み（`border-radius`。まるい印の 50% のほかは 0）、すりガラスのぼかし（`backdrop-filter`）、ふわっとした影（`--shadow` などの大きなぼかしの影）をやめた。浮かぶメニューは影の代わりに濃い線（`--line-strong`）で分ける。
  - 次の日（2026-12-05）、プレビューを見たユーザーの「やっぱ丸く戻して」で、角の丸みだけを前の値に戻した（62か所。歩くときの操作 `.walk-bar` は 3D の上の欄 `.three-overlay` と同じ 8px）。ぼかしと影をやめたこと・浮かぶメニューの濃い線・ピントの枠（`outline: 2px solid var(--accent)`）はそのまま（下の「気をつけること」）。
- **2026-10-19（その9）**: 「重い」「ペンで描くなのに範囲になってる」「ドーナツも描けるように」「川の真ん中の線」「すべて見直せ」への対応。
  - 軽くする（`src/main.ts`）: `rebuildThreeScene` は2Dだけを表示中なら作らず（`threeSceneKey = null`、3Dを見るときに `ensureThreeScene`）、間取り・屋根・隠した階・屋根の表示・絵柄の JSON（`threeSceneSignature`）が前と同じなら選択の枠だけ直す（`refreshSelectionBoxes`。枠を付ける物には `userData.selectionTarget`）。家具・ドア・窓は形を決める値の JSON を鍵に作り置きを `clone` して使い（`cachedModel`。形と材質は `cachedResources` に入れ、`disposeGroup`・`removeThreeObjects` では捨てない。3回の作り直しで使われなければ `trimModelCache` で捨てる）、草の置き場所も作り置き（`grassCache`）。捨てる形・材質は次に3Dを描いた後で捨てる（`pendingDisposal` → `flushDisposal`。先に捨てるとシェーダーを組み直して重い）。影は `renderer.shadowMap.autoUpdate = false` で、物や光が変わったときだけ `needsUpdate`。シーンを作り直さずに3Dを変える所（`syncThreeWhileDragging`）では `threeSceneKey = null`。E2E の3Dを調べる関数は先に `ensureThreeScene()` を呼ぶ。測り方は `.codex/perf.mjs`・`.codex/cpu.mjs`（作業用）。
  - ペンで塗る（`src/brush-area.ts`）: 描き方に `brush`（床と、池・花壇・芝生・ラグだけ。`isAreaKey`）。線を幅のある帯（区切りの四角と点の丸）にして `polygon-clipping` で合わせ（`brushStroke`）、重なった同じ物（床は同じ素材で名前のない物、自由な形は同じ種類）と `unionRegions`、けずるときは `subtractRegion`。床は `floorFromRegion`（輪郭128点・穴32まで）、自由な形は `freeFrame(outer, margin, holes)` で `path` と `holes`（割合の輪）にする（`paintFloor`・`paintFreeArea`）。ペンのツールでは閉じる形ははじめから塗る（`drawMethodFor`）。床の「囲んで描く」と「ペンで塗る」は部屋のツール。
  - 自由な形の穴: `holes` を持てるのは池・花壇・芝生・ラグ（`normalizeFreeHoles`）。`freeHoleOutlines` は外側と逆向きにそろえるので、縁からずらすと外側も穴も陸の側（池の島の縁にも石）。2Dは `fillRegion`（evenodd）、3Dは `outlineSlab` の `holes`。当たり判定は `freeShapeTester`。
  - 川は真ん中の線をやめ、`freeRiverRipples` の波の印（2Dの線と3Dの細い筋が同じ所）と、3Dは岸ほど深い色の水面（`waterRibbon`）。テンプレートの自然な形の池などは `trace(..., { curve: true })` で点を通る曲線にする。花壇の花・池の縁の石・芝生の株は、引いて見ても黒くつぶれないよう縁取りを細くした。
- **2026-10-19（その8）**: 「壁の一種としてもいいね」「壁の種類を追加して」で、壁に `wallStyle`（`src/wall-styles.ts` の `WALL_STYLES`。ふつうの壁は持たない）を足した。2Dは `drawWallBody2d`、3Dは `addWall3d` → `addStyledWall3d`（厚み・高さ・色・目地・土塀の瓦の笠。端は2Dと同じく厚みの半分だけ伸ばす）。石垣・生け垣・竹垣・フェンスは `freeWallItem` で自由な形の家具と同じデータにし、2Dは `drawFreeShape2d`、3Dは `addFurniture3d` で作る（2Dと3Dの一致は自由な形のまま。ドアの所はあく）。一覧の「壁」（`PALETTE_ORDER` の `walls`、建具のすぐ後）と、壁のツール・選んだ壁の欄の絵の選び方（`wallStylePickerHtml`、見本は `wallStyleSwatchUrl` が2Dと同じ描き方で作る）。E2E は `tests/wall-styles-editor.mjs`（`--wall-styles-only`）。
- **2026-10-19（その7）**: 「石垣とか竹垣とかまっすぐ書きたいものはまっすぐ」「曲線で書けるようにも」で、描き方を3つ（`DrawMethod`: trace・straight・curve）にし、物ごとに覚える（`drawMethods`、`viewState.drawMethods`。はじめから直線なのは `STRAIGHT_DRAW_KINDS`）。直線の自由な形は、角の点を3つ重ねて（`free-shapes.ts` の `sharpCorners`）、なめらかにする処理（2Dも3Dも共通）でも角が丸まらないようにした。曲線は `curveThrough`（セントリペタル Catmull-Rom。点を通る）。直線で、点を打つ前にドラッグしたら1本の直線・四角（`placeStraightDrag`）。床は「線で囲んで床を作成」が直線か曲線（曲線は `tracedFloorPoints` で128点に収める）。
- **2026-10-19（その6）**: 「全部囲って書くかペンで描くか選べるように」で、描き方（`drawMethod`。`viewState.drawMethod` に覚える）を足した。「囲って描く」では、ペン・なぞれる物（`isTraceableKind`）も「線で囲んで床を作成」と同じ点打ち（`floorDraft`。`isPointDrafting`・`draftTarget` で、何を作るか・閉じる形か・最低の点の数を決める）で描き、`finishShapeDraft` で置く（点はそのまま `exact` で、なめらかにしない）。床は、部屋のツール＝ペンで描く、線で囲んで床を作成＝囲って描く として、欄の「描き方」でツールを切り替える。点を打っている間の見本も、打った点のまま（`drawPaintPreview`・`drawFreeShapePreview` の `exact`）。
- **2026-10-19（その5）**: 「家具移動モードを押しても最初其れにならない」「床とかを動かせない」で、3Dの移動ボタンを、選択と関係なく入れ切りする移動モード（`threeMoveMode`）にした。前は、ダブルクリックで家具を選ぶと黙って移動の状態（`threeMoveId`）になり、ボタンも光るので、最初に押すと切れていた。いまはボタンは `threeMoveMode` だけを表し、ダブルクリックで選んだ家具は今までどおりそのまま動かせる（`threeMoveId`）。移動モードでは、押した物を `beginThreeMove`（屋根は屋根の高さ、ほかは床の高さの面で動かす）で `moveEntity` / `moveSelection` する。ほかのツールにするか Esc で終わる。「輪郭を編集じゃなくてペンとかで」で、床の欄に「なぞり直す」（`floorRetraceId`、`retraceFloor`。部屋のツールでなぞった形・四角をその床に当て、階段の穴は収まれば残す）。「文字だけじゃわかりずらい」で、床材の欄を模様の絵の並び（`surfacePickerHtml`・`bindSurfacePicker`、見本の絵は `surfaceSwatchUrl` で一度だけ作る）にした。
- **2026-10-19（その4）**: 「ペンで描けてもいいね川とか道とか」で、ペンに「描く物」（`penSettings.kind`・`PEN_KINDS`。ペンの線と自由な形13種類。`viewState.pen` に覚える）を足した。ペンで自由な形を描くときは、一覧から置くときと同じ `placeFreeShapePath`・`drawFreeShapePreview` を使い、幅も同じ「最後に使った幅」（`freeWidthByKind`）。描いたあとは選ばず、ペンのまま続けて描ける。ペン先の丸は、その形の帯の幅（`freeBandWidth`。選ぶときの当たりと共通）。E2E は `tests/free-shape-editor.mjs` の最後。
- **2026-10-19（その3）**: 「マージしてから全部直せ」で、全テンプレートを点検し（屋根を突き抜ける家具・屋根のない部屋・何もない所の屋根・部屋の中を通る自由な形・重なった家具・ふさがれたドア）、見つかった所を直した。屋根のなかった14個に屋根を付け、ドアは開く向きを逆にするか家具を動かした。同じ決まりを `tests/templates.test.mjs` に足した（家具の重なり・ドアの開く所と前後40cm・壁で囲んだ部屋の上の屋根か上の階。わざと重ねる組は `STACKED`、屋根のない庭は `OPEN_ROOMS`）。「TRPGの表記いらない」で、家具の分類「ファンタジー・TRPG」を「ファンタジー」にした。「ペンで描くとき太さ分かるように」で、ペン先の丸（`penCursor`・`drawPenCursor`、太さを変えている間は `previewPenSize` で真ん中に）。「床地面素材 全部 なぞって形を決められるように」で、部屋のツール（床・地面の素材もこのツール）は、ぐるっとなぞると（`isFloorTrace`: 道のりが始めと終わりの距離よりずっと長い）その形の床（`addFloorFromTrace`、輪郭は `floor-outline.ts` の `tracedFloorPoints`。交わった線は polygon-clipping でほどき、128点に収める）。始めの所に戻ってきてもクリック扱いにしない。「形をなぞれるものが分かりにくい」で、なぞれる物のボタンに波線の印（`markTraceable`）と、一覧に「なぞって形を決める」の欄（`PALETTE_ORDER` の `trace`）。
- **2026-10-19（その2）**: 「テンプレートあと100個くらい追加」で、103種類を足して153種類にし、分類を11にした（「住まい」「和風・歴史」「屋敷・宿」「お店」「学校・仕事場」「公共・医療」「文化・娯楽」「屋外・街」「乗り物」「ファンタジー」「SF・ホラー」。前からある物も分け直した）。どれも `tests/templates.test.mjs` の決まり（家具が部屋の中で壁を突き抜けない、ドア・窓が壁の上、部屋の名前が家具や自由な形に隠れない、上の階の下に階段、いちばん上の階に屋根）を通す。自由な形の点は、間取りの縁ちょうどだと丸めで外に出て落ちるので、縁から10cm内側に置く。大きな丸い部屋（`roundRoom`）は、床の輪郭の点が128を超えないように、半径544cmより大きいと弦を長くする。テレビ台は幅に合わせて画面が大きくなり、高さも指定できない（幅10mだと屋根を突き抜ける）ので、大きな画面は普通の幅を並べる（映画館のスクリーンは白い黒板にした）。消防車（バス）などの高い物は `height` で壁（2.6m）より低くする。屋根の下に部屋のない角を残さない（パン屋）。コンサートホールは平らな屋根の上に丸屋根（`elevation`）、商店街の通りには透ける屋根（色の末尾2桁）。自由な線を始めの点に戻して輪にすると、点を減らす処理（`simplifyFreeLine`）が長さ0の線分との距離を0と見て、形が消えていた（線分までの距離に直した。寺の五重塔の芯・学校の屋上のフェンス・校庭のトラックもこれで出るようになった）。README の表は、日本語はアプリの説明（`title`）、英語は訳を書いた。
- **2026-10-19**: 「池とかも自由に形作れるように」「他自由に形作れたら面白いものは反映して」で、自由な形（`src/free-shapes.ts`）。池・花壇・ラグ・フェンス・竹垣・飛び石は、なぞったときだけ `path` を持つ（クリックならいつもの形）。新しい芝生・川・小道・生け垣・石垣・線路はいつも `path` を持つ（なければ `defaultFreePath`）。置き方は足跡・破片と同じ「なぞって置く」（`placeFreeShapePath`、なぞり直しは `pathRedrawId`）。幅は `brush`。選ぶのは形の上だけ（`isPointOnFreeShape`）。草地の草は、形の上には生やさない（`GRASS_FREE_KINDS`）。帯を多角形の合成（polygon-clipping）で作ると長い道すじで1秒近くかかったので、2Dは太い線、3Dは箱と丸い柱にした。`npm run compare` は自由な形の「なぞった形」も並べる。E2E は `tests/free-shape-editor.mjs`（`--free-shapes-only`）。「城とか神社とかテンプレートに外見も作りこめ」で、テンプレートの作り方に `trace()`（自由な形をたどる点で置く）と屋根の `elevation` を足し、城（城壁・見張り台・門楼・堀・跳ね橋）・神社・寺（五重塔は屋根を5つ重ね、芯は細い石垣の輪）・武家屋敷・教会の外まわりを作った。自由な形はなめらかにするとき角を最大30cmしか切らない（長い塀の角が大きく丸まらないように）。`tests/templates.test.mjs` は、自由な形を範囲の四角ではなく形そのもので確かめる。E2E の再読み込みは DOMContentLoaded で進み、止まったら1回やり直す（`tests/editor.mjs` の `open`）。
- **2026-10-18**: 「3dの方も絵柄を追加」「全ての家具や設備をリアルな絵柄も追加して3Dの方で」で、3Dの絵柄15種類（`src/three-style.ts`。3D欄の `#threeStyleSelect`、`viewState.look3d` に覚える）。描くのは `renderThreeView()`（3Dの画像の書き出しも同じ）。リアルは `applyThreeStyle()` がトーンマッピング・`RoomEnvironment` の映り込み・影の細かさ・空（`realSkyTexture`）・地面（`addRealGround`、方眼の代わり）・かすみを切り替え、作り直しのたびに `realizeMaterials()` で材質のシェーダーに模様を足す（材質の名前で分けるので、壁・床・屋根の材質にも名前を付けた）。「3Dの方の左クリックも真ん中を中心じゃなくて視点を中心に」は、押した所を中心に回す意味にした（ホイールと右ドラッグもマウスの位置が基準のため）。「視点移動制限をなくして」で上下の制限をなくした。「家具を動かすとリアルタイムに3dに反映」は `syncThreeWhileDragging()`（家具はその家具の3Dだけ動かす・作り直す。ほかは作り直しにかかった時間に合わせて間引いて全体を作り直す）。E2E は `tests/three-style-editor.mjs`（`--three-style-only`）と `tests/live-three-editor.mjs`（`--live-three-only`）。
- **2026-10-15（その2）**: 「いくつかのファイルを組み合わせる機能」で、上のバーに「組み合わせ」（`#combineButton`・`#combineMenu`・`#combineInput`（複数選べる））を足した。`combinePlans` が書き出したファイルをいまの間取りに足す。置き方（`combinePlacement`。`viewState.combine` に覚える）は、右に並べる（`planBounds` の右へ `COMBINE_GAP`）・同じ位置・上の階に積む。並べる・重ねるときは `floorAtLevel` で同じ階どうし（地下も）を合わせ、足りない階は足す。足した物は新しいIDにし、屋根の `floorId` は付け替える。足したあと、表示中の階の足した物を `selectMany` で選ぶ。何もない間取りに足すときは「同じ位置」と同じ。E2E は `tests/combine-editor.mjs`（`--combine-only`）。
- **2026-10-15**: 「3Dはドアもダブルクリックで選べるように」で、3Dのドア・窓を家具と同じ扱いにした（`isThreeDoubleSelect`）。ダブルクリック（タッチは長押し）で選び、1回のクリックでは選択を変えずに案内（`#threeHint`）を出す。それまでのドア・窓は1回のクリックで選ばれていた（ダブルクリックでも選べてはいた）。床・壁・屋根などは1回のクリックのまま。`tests/three-press-editor.mjs` に足した。
- **2026-10-14（その3）**: 「違う屋根を別の高さに置けるように」で、屋根に `elevation`（設置階の壁の上からのずれ cm、±`ROOF_ELEVATION_LIMIT`）を足した。「選択中」の「上げ下げ cm」で変え、`addRoof3d` の高さに足す。2Dは変わらない。「2dで屋根を選択できない？」で、縁だけでなく棟などの線（`roofLines2d`。2Dの描画と共通）と、選択ツールで何もない所を押したときの屋根（`roofAt`）でも選べるようにした。「ドアも選びずらい」で、開き戸の開く範囲（`isPointInDoorSwing`）と、ドア・窓は壁の厚みのぶんも当たりにした（`tests/doors-editor.mjs`）。E2E は `tests/roof-color-editor.mjs` に足した。
- **2026-10-14（その2）**: 「和風をこんな上に置くな」「改めて使う順にして」で、一覧を `PALETTE_ORDER` のよく使う順にした（建具 → 家の中の家具 → 階段・床・屋外・屋根 → 和風などの場面ごとの物 → 図形の壁）。「被りがあってもばらけさせても」は、重ねて出す物（`also`）を足したうえで、検索では1つだけ出すようにした。「ダブルクリックか長押しで2dのほうは選択に」「3Dの方も選択できるように」は、家具を置くツールのままダブルクリックすると椅子が置かれてしまっていたため、1回目で置いた物を取り消してそこにある物を選ぶようにした（2D・3D。タッチは2回タップと長押し。`tests/double-press-editor.mjs`）。2Dの選択ツールの1回クリックで選ぶのは変えていない。
- **2026-10-14**: 「一回の屋根が選択できない」（1階の屋根）は、2Dの当たり判定で庭・地面の床が屋根の縁より先に拾われていたのが原因。`hitTest` で屋根の縁（`roofEdgeAt`。いま見ている階の屋根が先）を床より先に調べるようにした。「屋根の色も変えられる」で屋根に `color`（見本 `ROOF_COLORS` とカラーコード。透かせる）。「鳥居を追加」「もっとたくさんの家具や設備を追加」で、部品で組む家具を一般化して65種類を足し（`PART_KINDS`）、分類を7つ足した。「床材も追加」で床材を17種類足した（`surfaces.ts`）。テンプレートも新しい家具・床材に置き換えた（神社の鳥居・学校の黒板・病院のベッドなど）。E2E は `tests/roof-color-editor.mjs`（`--roof-color-only`）。
- **2026-10-13**: 「和風の障子とかをドアに追加して」「襖とか」「門戸・玄関戸とか」「被ってもいいから」「分類とかを見直して」で、ドアの種類を8つにし（`opening-shapes.ts`）、和風のテンプレートの引き戸を障子・襖・格子戸・板戸に変え、一覧の分類を `FURNITURE_GROUPS` に移して重ねて出せるようにした。「3dは長押しとダブルクリックどっちがいいかな」には、マウスはダブルクリック（回すつもりで止まったときに家具が動く事故がない）、タッチは長押しと答え、1回クリックで選び方の案内（`#threeHint`）を出し、タッチの長押しで選んでそのまま動かせるようにした（`tests/three-press-editor.mjs`）。
- **2026-10-10**: 「もっとたくさん」と言われ、テンプレートを50種類（「屋外・乗り物」「ファンタジー・SF」の分類を足して6つ）、2Dの絵柄を17種類（メニューは5つの分類）にした。寺の墓地のために、家具に「墓石」を足した（2Dと3Dは `GRAVE_PARTS` で同じ配置）。

---

## 10. 気をつけること・残っている課題

- **見た目**: すりガラスのぼかし（`backdrop-filter`）とふわっとした大きな影を使わない（2026-12-04 にユーザーから「AIぽさ消せない」）。分けるのは線と面の色で。角の丸み（`border-radius`）は使う（同じ日に一度ぜんぶ 0 にしたが、次の日に「やっぱ丸く戻して」で前の値に戻した）。新しく足すボタンや欄も、まわりと同じくらい丸める（ボタン・入力欄 6〜8px、浮かぶメニュー 10px）。
- **開発用サーバーは `C:` を大文字で**: 作業の場所が小文字の `c:Users…` のまま `vite`（`npm run dev`・E2E・`.codex` の試しの台本）を動かすと、画面に「No matching HTML proxy module found from …/index.html?html-proxy&index=0.js」の赤いエラーが出て、アプリが動かない（index.html の中の `<script>` の名前が、大文字・小文字の違いで別の物になる）。`cd "C:/Users/…/madori-main"` のように大文字の `C:` に移ってから動かす。
- **2026-10-10 の選択操作**: `main.ts` の `multiSelection` は保存しない一時的な集合で、既存の `selectedId` を主選択として残す。Ctrl/Cmd＋クリックで追加・解除し、2Dは全要素を、3Dは家具をつかんでまとめて動かせる。`selection.ts` が共通の差分を足し、元の座標をスナップし直さない。固定した物は除外する。1ジェスチャー1履歴、Esc・pointercancel・フォーカス喪失で原位置へ戻す。描くツールは短いクリック、置くツールは450msの長押しで選択する。`tests/selection-editor.mjs` は通常のE2Eから呼ぶ。
- **2026-10-10 の和風家具12種類**: 畳・座布団・ちゃぶ台・屏風・障子の衝立・行灯・階段箪笥・囲炉裏・火鉢・縁台・檜風呂・つくばい。`furniture-shapes.ts` の `japaneseParts` と `JAPANESE_MATERIALS` が2D・3D共通の部品データ（2026-10-14 に、ほかの家具にも使えるよう `furnitureParts` と `PART_MATERIALS` に広げた）。高さ1cm〜30m（ほかの家具の下限10cmはそのまま）。標準・横長・縦長・最小の形と高さは家具の単体テストで確認する。

- **前のメールアドレスが古いコミットに残っている**: サイトと README からは消したが、昔のコミットの中には残っている。履歴の書き換えを提案したが、行っていない。どうするかはユーザーが決める。
- **画像付きフォームの自動入力**: 確かめられていない（上の表）。
- **2Dの絵柄の重さ**: 家具がとても多い間取りでは、ドット・筆・古地図・黒板で動かしたときに少し重いことがある。
- **取ってきたばかりの環境の E2E**: 2026-10-09 に新しく clone した所で8回試したら、2回、人の模型のテストの後の再読み込み（`page.reload`）が止まって失敗した（待ち時間を120秒にしても止まったままだったので、遅いのではなく止まっている）。どちらも初めのころの実行で、同じ所で繰り返すと6回とも通った。いつもの作業場所では一度も起きていない。開発用サーバー（Vite）とテストの組み合わせで起きているとみているが、原因は分かっていない。公開中のサイトでは起きていない。失敗したら、もう一度実行する。続くようなら調べる（止まったときに `Debugger.pause` でページの処理の場所を見る方法を試した。そのときは再現しなかった）。
- **上のバーの詰め方**（2026-11-15）: 固定の幅（1599px・1039px）で詰めていたら、1040〜1270px くらいでアプリの名前がボタンの下に潜り込んでいた（間取り専用版でも。E2E はボタンの押しつぶしだけ見ていて気づけなかった）。いまは `main.ts` の `fitTopbar` が実際に並べて測り、入りきらない分だけ `.topbar` の `data-compact` に段階を足す（`note` 文を隠す → `link` 間取り専用版のボタンを絵だけ → `buttons` 文字のボタンを全部絵だけ → `view` 表示の切り替えも絵だけ → `title` アプリの名前を隠す・ロゴは残す。CSS は styles.css の「上のバーの詰め方」）。言語・字体・お知らせの文の長さで幅が変わるため、測って決める。幅が変わったとき・言語を変えたとき（`onLanguageChange`）・文を消したときに決め直す。スマホ（幅760px以下）は `data-compact` を付けず、styles.css の並べ方のまま。E2E はアプリの名前が隠れないこと・文が途中で切れないことも見る。
- **起動の順番（TDZ）**: `main.ts` は上から順に実行される。トップレベルの文（`let state = loadInitialState()` など）が呼ぶ関数の中で、その文より後ろの `const` / `let` を読むと止まる。止まる所が保存データの読み込みだと、例外は「保存データが壊れていた」として扱われ、利用者の間取りが開かなくなる（2026-11-15 に見つけて直した）。`tests/startup-order.test.mjs` が見つけるので、落ちたら値の宣言を前に移す。
- **階の並べ替えと屋根**: いちばん上の階の屋根は、並べ替えたあとのいちばん上の階に載せ替え、ほかの屋根はその階と一緒に動く（理由は上の 2026-11-15）。屋根の「設置階」で、あとから選び直せる。
- **間取り専用版への入り口**: 本体の上のバーの `#planEditionLink`（表示の切り替えの左。間取り専用版の中では `.plan-edition-link` で隠す）と、左の欄の「間取り専用版（3Dなし）を開く」。上のバーのお知らせ（`#editionNote`）は消せるが、ボタンはいつも出る。
- **`.codex/`**: 作業用（git に入らない）。テストの結果画像や一時的なスクリプトが入る。消えても困らない物だけ置く。テンプレートの見直し用の `template-gallery.mjs`（全テンプレートの3Dと各階の2Dの一覧画像）と `door-check.mjs`（地上階に外へのドアがあるか）を置いた（消えても作り直せる）。
- **`public/sitemap.xml`**: 公開する物の最終更新日は、ビルドのときにコミットの日付になる（`vite.config.ts` の `sitemapLastmod`）。
- **Google の検索結果のサイト名が「Cloudflare」になる**（2026-10-10 にユーザーから）: `*.pages.dev` は Cloudflare の名前で出ることがある。`index.html` の WebSite の構造化データ（2026-07-24 から入っている）に、`alternateName`（Madori Quick 3D・間取りクイック・madori-5yu.pages.dev）を足した。Google の説明では、名前の候補が使われないときは、サブドメインそのもの（madori-5yu.pages.dev）を名前にすると使われやすい。反映には Google が読み直すまで日数がかかる（Search Console の「URL 検査」→「インデックス登録をリクエスト」で早まる）。いちばん確実なのは独自ドメイン。
  - 2026-10-21 に `alternateName` からドメインを外していたが、11月になっても「Cloudflare」のままだった（11-10 にユーザーから）。Google のサイト名の説明（https://developers.google.com/search/docs/appearance/site-names の「What to do if your preferred site name isn't selected」）では、希望の名前が選ばれないときは、まず `alternateName`、次にドメイン・サブドメインを**小文字で** `alternateName` に入れると「強く考慮する」とある（`name` そのものをドメインにするのは最後の手段）。ドメインの候補は希望の名前（間取りクイック3D）と取り合うのではなく、選ばれないときの控えなので、2026-11-15 に `madori-5yu.pages.dev` を戻した。外してしまわないよう `tests/site-name.test.mjs` が確かめる（WebSite の節は1つ・`name`・`url`・控えのサブドメイン、title・og:site_name・application-name・見出し・canonical がそろっているか）。同じ症状の vercel.app の例（Vercel のコミュニティ、2026-01）も、読み直しを待つ以外の答えは出ていない。
  - 直したあとは、Search Console で本番のトップを「URL 検査」→「インデックス登録をリクエスト」すると早まる（ユーザーの操作。Google への自動の問い合わせは、ロボットよけの画面になるので使えない）。

---

## 11. やりたいことの候補（2026-10-05 にユーザーへ出した案。まだ決まっていない）

1. 複製・コピー／貼り付け・範囲選択・一括移動は2026-10-10に実装済み。クリップボードはアプリ内の一時データで、同じ階には40cmずつずらし、別の階には同じ座標に貼る。複数選択中のRは全体を90度回転、矢印キーは20cm（Shift付きは100cm）移動
2. 下絵（間取り図の画像を読み込んで、なぞって描く）
3. 部屋の広さの表示（帖・㎡）
4. URL で共有（間取りを URL に詰める。サーバーには保存しない）
5. 3Dの中を一人称で歩く
6. TRPG 向けのマス目（1マスの大きさ、A1・B2 の座標、距離を測る）
7. 3Dにも絵柄（ドット風・アニメ調）

---

## 付録: 3D人への情報提供の下書き（創作向け、2026-10-08）

3D人（3DCGのニュースサイト）の問い合わせフォームに送るための文。フォームの欄は「お名前・メールアドレス・件名・メッセージ本文」。
お名前とメールアドレスは、送る人が入れる（個人のアドレスは、ここには書かない）。

<details>
<summary>件名と本文</summary>

**件名**: 【情報提供】漫画の背景資料やTRPGのマップ作りに使える、ブラウザの間取り3D化ツール「間取りクイック3D」

```
3D人 管理人様

はじめまして。ブラウザで使える間取り作成ツール「間取りクイック3D」を個人で開発している者です。漫画やイラスト、TRPGなどの創作に役立つツールになってきたため、情報提供としてご連絡しました。

■ 間取りクイック3D
https://madori-quick.pages.dev/

作品の舞台になる部屋や建物を2Dで描くと、その場で3Dの模型になります。インストールやログインは不要で、無料で使えます（現在α版・PC推奨）。

創作で役立つところ
・漫画・イラストの背景資料に：描いた間取りを3Dで好きな角度から見て、そのままPNG画像にできます。光の向きや影も変えられるので、パースや光の当たり方の参考になります
・人の模型（身長約170cm）で、キャラクターと部屋の大きさの関係を確かめられます。関節を自由に動かせるので、ポーズや構図の検討にも
・小説や脚本の舞台設定に：部屋の配置や人の動きを、図と3Dで整理できます
・TRPGやマーダーミステリーのマップに：番号の印・足跡・血痕・破片・倒れた人（チョークの線）など、事件・調査用のパーツがあります
・2Dの絵柄を「ドット絵」「和紙に墨の筆描き」「鉛筆の下描き」「マンガのトーン」「古地図」「黒板」「水彩」「ホラー」「レトロゲーム」などに切り替えて、そのまま配布用の地図画像として書き出せます
・洋館・旅館・病院・学校・寺・城・駅・遊園地・宇宙船など150種類以上のテンプレートから、すぐに舞台を作れます

基本の機能
・家具・設備82種類。2Dの記号と、3Dを真上から見た形がそろうように作っています
・複数の階（地下も可）、屋根、床材、透明度つきの色、テキスト、ペン
・作ったデータはブラウザの中にだけ保存され、サーバーには送られません

商用も含めて無料で、作った間取りや画像を公開・配布するときは「間取りクイック3D」のクレジット表記（できればURLも）をお願いしています。

TypeScript / Three.js / Vite で作っており、ソースはGitHubにあります。
https://github.com/tghcgu/madori

紹介やレビューに使える画像（創作向けの作例を含む2D・3Dのスクリーンショット）が必要でしたら、ご用意します。ご意見や不具合のご報告は、こちらのフォームでも受け付けています。
https://docs.google.com/forms/d/e/1FAIpQLSd2tDbVHoz1r5CUKdsK221_-KkIjx0U6NSRZFmiZZqPWk7jEg/viewform

お忙しいところ恐れ入りますが、ご検討いただけましたら幸いです。
```

</details>
