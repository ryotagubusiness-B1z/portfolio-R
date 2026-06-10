# RYOTA Portfolio

ネイビー × クリームのポートフォリオサイト。カーソルとスクロールに連動して動きます。
ビルド不要のバニラ HTML / CSS / JavaScript なので、そのまま GitHub Pages で公開できます。

## ファイル構成

| ファイル | 役割 |
|----------|------|
| `index.html` | ページの中身（文章・セクション） |
| `style.css` | 見た目（色・レイアウト・アニメ） |
| `script.js` | 動き（カーソル追従・スクロール連動など） |

## ローカルで見る

`index.html` をブラウザにドラッグ＆ドロップするだけで表示できます。

## GitHub Pages で公開する

1. このリポジトリに 3 ファイルを push する
2. GitHub の `Settings` → `Pages` を開く
3. `Source` を `Deploy from a branch`、ブランチを `main` / フォルダを `/ (root)` に設定
4. 数分後に `https://ryotagubusiness-b1z.github.io/portfolio-R/` で公開されます

## 自分用に書き換えるところ

- **プロフィール写真**: `index.html` の `about__media` の `img src`
- **自己紹介の文章**: `about` セクション
- **数字（学習年・制作数など）**: `data-count` の値
- **作品**: `works` セクションの画像 URL・タイトル・説明（`#` のリンク先も実際の URL に）
- **連絡先メール**: `contact` の `mailto:` と、フッターの GitHub リンク
- **色を変えたい**: `style.css` の先頭 `:root` にある色トークン

## 配慮していること

- `prefers-reduced-motion`（モーション軽減）設定時はアニメを停止
- スマホ・タブレットのレイアウト対応
- タッチ端末ではカスタムカーソルを自動で無効化
