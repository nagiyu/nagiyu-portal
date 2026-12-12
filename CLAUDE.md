# CLAUDE.md

## 運用ルール

運用ルール・skill・agent・docs は [nagiyu-platform](https://github.com/nagiyu/nagiyu-platform) にある。
このリポジトリだけでセッションが始まったら、nagiyu-platform を add_repo で足して、その CLAUDE.md を読むこと。

## このリポジトリ固有のこと

- Portal のサービスを持つ。中身は nagiyu-platform の `services/portal/web`・`infra/root`・`docs/services/portal` から移したもの。アプリは web の 1 つだけで、ルートの直下に置く
- `infra/` のアプリのスタックは、スタック名と資材の名前を各ファイルに直に持つ。`infra/lib/service.ts` から組み立てるのは、GitHub Actions 用のロールのスタックだけ
- `docs/` の文書は frontmatter の `sources` と `sources_hash` で出典を持ち、PR で `.github/workflows/docs-sources.yml` が検査する。`sources` のコードを変えたら、文書の本文が今のコードと合っているかを確かめ、push の前に手元でハッシュを計算して `sources_hash` に書く。計算の仕方は nagiyu-workflows の README の「sources_hash の更新」にある。PR のコメントに出るハッシュは、検査が落ちたときの確かめに使うもので、その値を写すために push しない
- `infra/` は CDK のアプリで、ルートとは別の npm プロジェクト。`npm ci` と各 script は `infra/` で行う
- `docs-site/` (docs の公開サイト) も、ルートとは別の npm プロジェクト。`npm ci` と各 script は `docs-site/` で行う。中身は nagiyu-service-template の `docs-site/` を取り込んだもので、リポジトリ名は `docs-site/src/constants.ts` の `REPOSITORY_NAME` に持つ
