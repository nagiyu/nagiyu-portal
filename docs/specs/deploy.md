---
sources:
  - infra/bin/app.ts
  - infra/lib/cloudfront-lambda-stack.ts
  - infra/lib/cloudfront-stack.ts
  - infra/lib/github-actions-stack.ts
  - .github/workflows/deploy.yml
sources_hash: 2ef14412db7f73e875992c9b742fdc29e7b195210bb9dd1b8ab1850936b64afa
---

# Portal のデプロイ先

Portal はルートドメイン (apex) で公開する。実行の形が環境で違い、dev は Lambda の Function URL を CloudFront の背後に置き、prod は ECS (Fargate) を ALB と CloudFront の背後に置く。インフラの定義は `infra/lib/` にあり、CDK の app は `infra/bin/app.ts` である。アプリのスタックはすべて `us-east-1` に作られる。

## ホスト名

| 環境 | ホスト名 |
|---|---|
| dev | `dev.nagiyu.com` |
| prod | `nagiyu.com` |

ホスト名は、サブドメインを付ける共通の組み立て関数を使わず、`infra/lib/cloudfront-lambda-stack.ts` (dev) と `infra/lib/cloudfront-stack.ts` (prod) が環境で書き分けている。どちらもサブドメインのない apex である。

DNS レコードは、dev は `NagiyuRootCloudFrontDev` がゾーンの頂点に ALIAS を作る。prod は shared が apex の ALIAS を直書きしており、`NagiyuRootCloudFrontProd` はレコードを作らない。共通のしくみは nagiyu-platform の [デプロイ先 (platform)](https://github.com/nagiyu/nagiyu-platform/blob/develop/docs/platform/specs/deploy.md) を参照する。

## スタック

環境は CDK の context `env` (既定は `dev`) で決まり、`{Env}` は `Dev` / `Prod` である。dev と prod は別の AWS アカウントにある。`infra/bin/app.ts` は、ECR とロールのスタックを両環境で作り、それ以外は環境で分岐する。

| 環境 | 順 | スタック | 役割 | 含むリソース |
|---|---|---|---|---|
| 共通 | 1 | `NagiyuPortalEcr{Env}` | イメージの置き場 | ECR リポジトリ |
| dev | 2 | `NagiyuPortalLambdaDev` | アプリの実行 | Lambda (Function URL つき) |
| dev | 3 | `NagiyuRootCloudFrontDev` | 公開の入口と DNS | CloudFront、Route53 の ALIAS |
| prod | 2 | `NagiyuRootClusterProd` | 実行基盤 | ECS クラスター |
| prod | 3 | `NagiyuRootAlbProd` | アプリの入口 | ALB |
| prod | 4 | `NagiyuRootServiceProd` | アプリの実行 | ECS サービス (Fargate) |
| prod | 5 | `NagiyuRootCloudFrontProd` | 公開の入口 | CloudFront |
| 共通 | - | `NagiyuPortalGitHubActions{Env}` | このリポジトリの GitHub Actions が AWS に入るためのロール | IAM ロール (dev のアカウントは `nagiyu-portal-github-actions-dev` と `-pr`、prod のアカウントは `-prod`) |

dev の CloudFront スタックは、共通の CloudFront の基底スタックの上に作る。prod の CloudFront スタックは基底スタックを使わず、ALB の DNS 名と証明書を SSM から読んで直接組み立てる。

ロールのスタックのリージョンは、環境変数 `CDK_DEFAULT_REGION` で、未設定なら `us-east-1`。

### GitHub Actions のロール

ロールは、同じ名前の GitHub Environment (`dev` / `prod`) のジョブか、PR のジョブ (`-pr`) だけが引き受けられる。権限は、デプロイが実際に使う操作を、このサービスの資材に絞っている。

| 権限 | 使うところ |
|---|---|
| CDK の bootstrap のロール (`cdk-hnb659fds-*`) の引き受け | `cdk diff` と `cdk deploy` |
| `nagiyu-portal-ecr-{env}` への push (push の最後に確かめるマニフェストの読み取りを含む) と、ECR のログイン | イメージの push |
| `nagiyu-root-cluster-{env}` の `nagiyu-root-service-{env}` の `ecs:DescribeServices` | prod の ECS サービスの安定待ち。dev にはこのサービスが無い |
| `NagiyuPortal*` と `NagiyuRoot*` のスタックの `cloudformation:DescribeStacks` | スタックの出力の読み取り (ECR のリポジトリ、CloudFront のドメイン名) |
| public ECR のログイン | イメージのビルド (ベースイメージの pull) |

ロールができるまで CI は AWS に入れないため、スタックを最初に作るときは、合成したテンプレートを人が CloudFormation の画面から上げる。

## デプロイの流れ

`.github/workflows/deploy.yml` が行う。

| 項目 | 内容 |
|---|---|
| トリガー | develop・`integration/**`・master への push (文書・テスト・画面の撮影の仕組み・検査のワークフローなど、デプロイする資材に関わらないものだけの変更では走らない。記事の Markdown はイメージに入るので、変われば走る)。手動実行 (環境と、差分を見るだけ (`diff`) かデプロイまで行う (`deploy`) かを選ぶ。dev へデプロイするときは、対象の PR 番号と、ロックを持ち越すかを渡す。デプロイせずに、ロックを持ち越しに付け替えるだけ (`hold-only`) も選べる) |
| デプロイ先の環境 | 手動実行は選んだ環境。master への push は prod、それ以外の push は dev |
| AWS の認証 | デプロイ先の環境と同じ名前の GitHub Environment の変数 `AWS_ROLE_ARN` のロール |
| 並行実行 | 環境ごとに直列化する。実行中の run は止めず、待機中は最新だけ残す。dev のロックの判定と書き込みも、この直列化の中で行う |
| dev の排他 | dev へのデプロイは、ロックで、ほかのブランチのデプロイと排他する (下の「dev のロック」) |
| イメージのタグ | コミットの SHA |

```mermaid
flowchart TD
    A[diff<br/>dev のロック・全スタックの差分] --> B[infrastructure-ecr<br/>ロール + ECR]
    B --> C[build<br/>イメージを push]
    C --> D{環境}
    D -->|dev| E[Lambda と CloudFront をデプロイ]
    D -->|prod| F[Cluster / Alb / Service / CloudFront をデプロイ]
    F --> G[ECS サービスの安定待ち]
    E --> H[verify<br/>CloudFront のヘルスチェック]
    G --> H
```

| ジョブ | 内容 |
|---|---|
| `diff` | dev へデプロイするときは、先にロックを取る (下の「dev のロック」)。全スタックの `cdk diff` をログに残す。手動実行で `diff` を選んだときは、ここで終わる |
| `infrastructure-ecr` | `NagiyuPortalGitHubActions{Env}` と `NagiyuPortalEcr{Env}` をデプロイする。ロールに足した権限が、同じ実行の後続のジョブから効くよう、ロールのスタックを先に置く |
| `build` | ECR のスタックの出力からリポジトリを取り出し、イメージをビルドして push する。ビルド引数に、版 (`APP_VERSION`) とデプロイ先の環境名 (`NAGIYU_ENV`) を渡す |
| `infrastructure-app` | dev は Lambda と CloudFront のスタックをデプロイする。prod は Cluster・ALB・Service・CloudFront のスタックをデプロイし、ECS サービスが安定するまで待つ |
| `verify` | CloudFront のスタックの出力からディストリビューションのドメイン名を取り出し、そのドメインの `/api/health` が 200 を返すまで確かめる。環境の独自ドメインではなく CloudFront のドメインを叩く。dev では、載せたブランチとコミットを、ロックの置き場の `nagiyu-portal/current` に書く |

CloudFront のキャッシュ削除は行わない。

### dev のロック

dev へのデプロイ (push と、手動実行の `deploy`) と、手動実行の `hold-only` では、`diff` の初めに nagiyu-workflows の dev のロックの部品を呼ぶ。ロックの置き場は dev のアカウントの S3 バケット `nagiyu-dev-lock` で、キーの形と部品の振る舞いは [nagiyu-workflows の dev のロック](https://github.com/nagiyu/nagiyu-workflows/blob/develop/docs/dev-lock.md) にある。手動実行の `diff` と、prod へのデプロイでは、ロックを使わない。

| 場面 | 振る舞い |
|---|---|
| push で、先頭のコミットをマージコミットに持つ PR を引けない | デプロイせずに、成功で終わる (`diff` の後続のジョブは走らない) |
| ほかのブランチのロックがある | 持ち主を警告に出し、差分を取らずに `diff` が成功で終わる。後続のジョブは走らず、デプロイしない。ロックが消えたら、手動実行で流し直す |
| 手動実行 | 渡した PR 番号をロックの持ち主にし、実行したブランチの最新を載せる。持ち越しを選ぶと、ロックのキーを `pr-{PR 番号}.hold` にする |
| 手動実行の `hold-only` | 渡した PR 番号のロックを、持ち越し (`pr-{PR 番号}.hold`) に付け替えるだけで、差分もデプロイも行わない。`mode` は見ない。環境が dev でなければ失敗する |
| develop で走る | ロックを取る前に、マージ元の integration のロックを、持ち越しを含めてすべて消す |

ロックへの読み書きは、dev のロール (`nagiyu-portal-github-actions-dev`) で行う。権限はロックのバケットのポリシーが与えるので、ロールのスタックには足さない ([dev のロックの置き場](https://github.com/nagiyu/nagiyu-shared-infra/blob/develop/docs/specs/resource/dev-lock.md))。

## 理由

- dev と prod で実行基盤を分けている。prod は ECS の常時稼働のコンテナで動かし、コールドスタートを避ける。広告 (AdSense) の審査担当者を含めて、訪問者がいつでも速く応答するページを見られるようにするためである。dev はアクセスが少ないので、Lambda で動かし、常時稼働のコストを持たない。
