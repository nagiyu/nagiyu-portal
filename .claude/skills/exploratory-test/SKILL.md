---
name: exploratory-test
description: Portal の探索的テストの、サービスに固有の部分。探索的テストの Issue を進めるとき、Portal をローカルで起動してブラウザで探索するとき、探索担当のサブエージェントに Portal の起動の手順と勘所を渡すときに使う。探索担当に渡すパスと、起動の手順と勘所を持つ。
---

# 探索的テスト (Portal)

進め方の指針 (準備、探索担当の回し方、後片付け、起票の進め方、探索担当への共通の指示) は、nagiyu-platform の [`exploratory-test`](https://github.com/nagiyu/nagiyu-platform/blob/develop/.claude/skills/exploratory-test/SKILL.md) スキルにある。nagiyu-platform を `add_repo` で足し (読み取りだけでよい)、develop ブランチのそのスキルを読んで進める。このスキルは、指針の言う「サービスのスキル」にあたる。

記号の意味は次のとおり。

- `<ROOT>`: リポジトリルート
- `<W>`: web に割り当てたポート

## 探索担当に渡すパス

アプリはルートの直下に 1 つだけある。

| 記号 | 値 |
|---|---|
| `<web ディレクトリ>` | `<ROOT>` |
| `<docs ディレクトリ>` | `<ROOT>/docs` |
| `<CI ワークフロー>` | `<ROOT>/.github/workflows/check.yml` |

## 起動の手順

起動の形は、指針の共通の指示の「起動手順」の手順 3 を基本にし、ここでは「事前のビルド」と「`.env.test` に足す環境変数」だけを書く。

Node は `.nvmrc` の版 (26) が要る。コンテナの既定の Node では、`npm ci` が `EBADENGINE` で止まる。nvm で入れたら、`nvm use` だけでは PATH の先頭が変わらないことがあるので、入れた版の `bin` を PATH の先頭に置き、`node -v` で確かめる。探索担当にも、その PATH を渡す。

事前のビルドは無い。環境変数も seed もモックも要らない (AWS を使う画面が無い)。

`.env.test` が無いので、起動の形から `DOTENV_CONFIG_PATH` と `NODE_OPTIONS` の指定を外し、`NODE_ENV=development` だけを付けて起動する。

## 勘所

- 記事の描画の不具合は CSS (MarkdownContent の sx) に集中している。はみ出しを `document.documentElement.scrollWidth` で見られる (`html` や `body` に `overflow-x: hidden` は無い)。併せて要素ごとの右端 (`getBoundingClientRect().right`) も測ると、はみ出している要素まで特定できる。閉じたドロワーの Paper は画面の外に置かれているので、測定から除く。
- dev (https://dev.nagiyu.com) は認証不要で、ローカルと見比べられる。
- 390px で問題が出なくても、320px で出ることがある。はみ出しは 320px でも測る。
- はみ出しは、`load` のあと 1 秒ほど待ってから測る。読み込み直後は値が揺れる。要素ごとの右端を測るときは、祖先に `overflow-x: auto` や `hidden` がある要素 (横にスクロールする表やコードブロックの中身) も除く。
- 全ページが記事の Markdown から作る静的なページで、API は `/api/health` だけ。ロールも入力フォームも無い。
- Header・Footer・Link・法務の文書 (LegalSections)・404 の表示は、`@nagiyu/ui` から来る。原因がそこにあれば、起票先は nagiyu-ui。
- アクセシビリティは、`devDependencies` にある `@axe-core/playwright` で検査できる。`next dev` では、右下の Next.js Dev Tools のボタンが Tab の順と axe の結果に入る。本番には出ないので除いて考える。
- dev (https://dev.nagiyu.com) をローカルの chromium から開くときは、コンテナのプロキシ (`HTTPS_PROXY`) を chromium の `proxy` に渡し、証明書は `NODE_EXTRA_CA_CERTS` に `/root/.ccr/ca-bundle.crt` を置く。`proxy` には `bypass: 'localhost,127.0.0.1'` も付ける。付けないと、ローカルのページへのアクセスもプロキシを通って別物になり、axe やはみ出しの測定が偽の結果を出す。
- `next dev` のフッターの版は `v1.0.0` になる (`APP_VERSION` が無いときの既定値)。dev の版と違っても不具合ではない。

### 勘所の足し方

探索担当が返す「このサービスを探索するときの勘所」のうち、次回の手戻りを減らすものを、この節に足す。コードや既存の E2E を読めば分かることは足さない。足すときは、探索的テストの Issue の対応として、このファイルを変える Draft の PR を出す。
