# nagiyu-portal

Portal は、nagiyu.com のルートドメインで公開する技術メディア。AWS・Next.js を中心にした個人開発の実運用経験を、記事で発信する。目的と要件は [`docs/`](./docs/) にある。

運用ルール・skill・agent・docs の正本は [nagiyu-platform](https://github.com/nagiyu/nagiyu-platform) にある。

## 構成

| 場所 | 中身 |
|---|---|
| ルート | Next.js のアプリ (`@nagiyu/portal-web`)。記事の Markdown は `src/content/tech/` に置く |
| `infra/` | AWS CDK のアプリ。ルートとは別の npm プロジェクト |
| `capture/` | 画面の仕様 (`docs/specs/screen/`) に載せるスクリーンショットを撮る仕組み。ルートとは別の npm プロジェクト |
| `docs-site/` | `docs/` を GitHub Pages に公開する VitePress のサイト。ルートとは別の npm プロジェクト |
| `docs/` | 要件と仕様。置き方は `docs/layout.json` にある |
| `.claude/skills/` | Claude のスキル。`exploratory-test` は探索的テストの、Portal に固有の部分 (起動の手順と勘所) |
| `.github/workflows/weekly-exploratory-test.yml` | 探索的テストの Issue を週に 1 本立て、ラベル `claude` で Issue の窓口を呼ぶ |

## 開発

```sh
npm ci
npm run dev                   # next dev
npm run test:coverage         # カバレッジが 80% を下回ると失敗する
npm run test:e2e
npm run lint
npm run format:check
npm run check:internal-links  # 記事と画面のあいだのリンク切れを探す
```

`infra/` は `infra/` の中で `npm ci` してから、各 script を使う。

`capture/` と `docs-site/` も同じく、それぞれの中で `npm ci` してから、各 script を使う (lint・format:check・test:coverage と、型の確かめの `npx tsc -p .`。`docs-site/` は、サイトのビルドの `npm run build` も)。

PR では `.github/workflows/check.yml` が検査を流す。

## 画面の撮影

`docs/images/screen/` の画像は、手で撮らず、`capture/` で撮る。アプリをビルドして起動し、スマホと PC の幅で撮る。アプリを動かすため、ルートと `capture/` の両方で `npm ci` が要る。

```sh
npm ci
cd capture
npm ci
npm run capture                   # 全部の画面を撮り直す
npm run capture -- --screen home  # 画面を絞る (繰り返して複数指定できる)
```

| 環境変数 | 使いどころ |
|---|---|
| `CAPTURE_OUT_DIR` | 出力先を変える。撮り直して差分が出ないかを、今の画像と比べるとき |
| `CAPTURE_BASE_URL` | アプリを起動せず、その URL を撮る。シナリオを試すとき |
| `CAPTURE_CHROMIUM_PATH` | Playwright の版に合うブラウザが無い環境で、ほかの Chromium を使う |

- 画面と状態は `capture/src/service.ts` にある。状態を足したら、画面の仕様の「画面の見た目」にも同じ名前で足す
- 記事は `src/content/tech/` の実際の記事で撮る。記事が増えると一覧の見た目が変わるので、そのときは撮り直す
- ファイル名は `<画面>-<状態>-<端末>.png` で、画面の名前は `docs/specs/screen/` の文書の名前にそろえる
- 同じ環境なら同じ画像になるよう、見た目を固定している。ブラウザの版やフォントが違うと、文字の幅が変わって、折り返しの位置がずれることがある。差分が出たら、画面を変えたせいか、環境のせいかを分けてから載せる

## docs のサイト

`docs/` の文書は、`develop` と `integration/**` に入ると、`.github/workflows/docs-pages-deploy.yml` が `https://nagiyu.github.io/nagiyu-portal/` に公開する。手元で見るときは、`docs-site/` で依存を入れて開く。

```sh
cd docs-site
npm ci
npm run dev
```

文書は `docs/layout.json` の配置のどれかに置く。当たらない場所に置くと、PR の検査とサイトのビルドが落ちる。検査と公開の仕組みは `docs/specs/ci/docs.md` にある。

## ブランチとリリース

進め方は nagiyu-platform の [ブランチの規約](https://github.com/nagiyu/nagiyu-platform/blob/develop/docs/platform/rules/branching.md) のとおり。このリポジトリで違う点だけを書く。

- 版は、ルートの `package.json` の `version` (`@nagiyu/portal-web`) で持つ。`release/vX.Y.Z` の `X.Y.Z` はこの版にそろえる
- develop と `integration/**` に入ると dev へ、master に入ると prod へ、`.github/workflows/deploy.yml` がデプロイする

## ライセンス

MIT と Apache-2.0 のどちらかを選んで使える (`MIT OR Apache-2.0`)。

- [MIT License](./MIT_LICENSE)
- [Apache License 2.0](./Apache_LICENSE)
