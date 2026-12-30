# 「デザイン」タブの図版: 出典・権利・更新方法

`images/design/` にある図版の記録です。確認日は 2026-12-30。どの作品も YanTKYS のリポジトリですが、**公開されていることと、画像を転載できることは別**なので、各リポジトリの許諾範囲を個別に確かめて選びました。法的な鑑定ではありません。

## 選び方

- 既存の画面写真や合成見本は、許諾の対象外とされているものが多いため流用していません。許諾済みの**実装**を開いて撮影するか、許諾済みの**素材**をそのまま使っています。
- 公開デザインシステム（デジタル庁、Carbon、Fluent 2、GOV.UK など）を参考にした画面は使わず、独自デザインの画面だけを載せています。
- 画面に写るデータはすべて架空です。

## 図版と出典

| 図版 | 出典（確認したコミット） | 条件 | 作り方 |
| --- | --- | --- | --- |
| `lab-*.webp` `cover-lab.webp` | [design-lab](https://github.com/YanTKYS/design-lab/tree/2448563cdaac9fb0ad0c6a1b22f7cc345c0582f4) `site/`（申請一覧） | MIT（`site/` の自作の実装） | 折本・汀線・二色刷り・標示盤を撮影 |
| `skill-*.webp` `cover-skills.webp` | 同 `examples/`（窓口の呼び出し、部屋の予約台帳、市民講座の申込） | MIT（`examples/` の HTML・CSS・JavaScript） | 適用見本を撮影。型と彩の花枝は [design-skills](https://github.com/YanTKYS/design-skills/tree/v0.3.1/skills/n-stencil-ui/assets) にも MIT で収録されている自作 SVG |
| `itoman-*.webp` `cover-itoman.webp` | [itoman-design](https://github.com/YanTKYS/itoman-design/tree/83fe9b72f50ee2161401da89bc366b555af4cba5) `systems/`（ダッシュボード・4〜6月） | MIT（統一30案の実装） | 菊畑の灯り・三村のハーレーを撮影。上部の図版を避けて切り抜き |
| `icon-shisa-*.svg` | [okinawa-icons](https://github.com/YanTKYS/okinawa-icons/tree/691890a4e346cf00dca04511da87b02116f79638) `icons/` | CC0 1.0（`included` の題材） | 原本のまま |
| `icon-wall*.svg` | 同 `icons/color/` | CC0 1.0 | `included` の50題材を1枚に並べたもの。`held`（保留中）は含めない |
| `pattern-*.svg` | [okinawa-patterns](https://github.com/YanTKYS/okinawa-patterns/tree/96baf31df08bc5025c200e0937390cbc81f04895) `assets/` | CC0 1.0（素材と出力画像） | 原本のまま。`-light` `-mono` は公開中の配色表で色を置き換えたもの |
| `pattern-flyer.webp` `pattern-slide.webp` | このリポジトリの `scripts/design-images/*.html` | 紹介用の合成見本（再利用の許諾はしない） | okinawa-patterns の背景 `harbor`（A4縦）と `reef`（16:9）に架空の案内文を載せて撮影 |

条件の要約と MIT の全文は、図版と一緒に [`images/design/LICENSE.txt`](../images/design/LICENSE.txt) として配信します。

## 使わなかったもの

| 対象 | 理由 |
| --- | --- |
| design-lab の `docs/` と `examples/` の画像 | 自作と個別に確認できていないとして、MIT の対象外 |
| itoman-design の `assets/`・`systems/` の図版、ソース内のインライン SVG、README 用の画像 | MIT の対象外。転載には別途確認が必要とされている |
| okinawa-patterns の `docs/*.png` とサイト印 | 合成見本・識別用の図形として CC0 の対象外 |
| okinawa-icons の `prototypes/` と `held` の題材 | CC0 の対象外 |

itoman-design の撮影では、切り抜いた範囲に画像・SVG・背景画像が1つでも入ると `build-design-images.mjs` が失敗します。

## 画面の記録

`docs/screenshots/` は、追加時の「デザイン」タブを PC（1280px）と狭幅（375px）で撮った確認用の記録です。サイトには配信しません。

## 作り直す

紹介先の画面や素材が変わったときに、手元で実行します（Actions では実行しません）。Node.js 20 以上、Playwright（Chromium）、Noto Sans CJK JP・Noto Serif CJK JP が必要です。

```sh
mkdir -p ../works && cd ../works
for r in design-lab itoman-design okinawa-icons okinawa-patterns; do git clone --depth 1 https://github.com/YanTKYS/$r; done
cd -
node scripts/build-design-images.mjs ../works          # すべて
node scripts/build-design-images.mjs ../works itoman   # 名前に itoman を含む画面写真だけ
node scripts/check-data.mjs                            # designs.json に書いた寸法と実物の照合
```

作り直したあとに確かめること:

1. 紹介先の `LICENSE`・README の許諾範囲が変わっていないか。変わっていれば、この文書と `designs.json` の `terms` を直す
2. 文字や部品が下端で切れていないか。切れていれば、スクリプトの `shots` の高さを変える
3. 寸法が変わったら `designs.json` の `size` / `narrowSize` を直す
4. この文書の確認日とコミットを更新する
