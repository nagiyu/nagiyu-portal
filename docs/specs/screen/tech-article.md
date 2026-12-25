---
sources:
  - src/app/tech/[slug]/page.tsx
  - src/components/ArticleBreadcrumbs.tsx
  - src/components/MarkdownContent.tsx
  - src/components/ArticleCardLink.tsx
  - src/lib/breadcrumb.ts
  - src/lib/content.ts
  - src/lib/rehypeScrollableFocus.ts
  - src/lib/jsonLd.ts
  - src/lib/author.ts
sources_hash: 60da4063b1917b122bc54b188e924fdd7523e3dc80654c7a0c98b507ff4fe967
---

# 記事詳細画面

1 本の[記事](../term/article.md)を読む画面。本文のほかに、著者・日付・読了目安と、関連記事を出す。ログインは要らない。ヘッダー・フッターは[ホーム画面](./home.md)の「全画面で共通の部分」と同じ。

## 入口

- パスは `/tech/{slug}`。`{slug}` は記事のファイル名 (`.md` を除く)
- [技術記事一覧画面](./tech.md)・[ホーム画面](./home.md)の記事のカードと、ほかの記事の「関連記事」から来る
- 撤去した記事の旧 URL のうち、内容を引き継いだ記事があるものは、その記事へリダイレクトされて来る ([技術記事一覧画面](./tech.md)の「入口」)
- ビルド時に存在した記事の slug だけが開ける。ほかの slug は、リダイレクトする旧 URL を除いて、[404 画面](./not-found.md)になる

## 表示するもの

上から次の順に並ぶ。

| 部分 | 内容 |
|---|---|
| パンくず | 「ホーム」「技術記事」「記事の題名」を「/」で区切って並べる。ホームと技術記事は[ホーム画面](./home.md)・[技術記事一覧画面](./tech.md)へのリンク。最後の記事の題名はリンクにせず、現在のページとして示す |
| 題名 | 記事の `title` |
| メタ情報 | 著者 (「About」へのリンク)、公開日、最終更新、読了目安 |
| カテゴリ | 「カテゴリ:」と[カテゴリ](../term/category.md)のラベル。`categories` があるときだけ |
| タグ | [タグ](../term/tag.md)のチップ |
| 概要 | 記事の `description` |
| 本文 | Markdown を変換した HTML |
| 関連記事 | 見出し「関連記事」と、最大 3 件のカード (題名、概要、タグ) |

- 著者は、記事の `author`、なければ「なぎゆー」
- 「最終更新」は、`updatedAt` があり、公開日と違うときだけ出る
- 読了目安は「約 N 分」。本文から HTML タグと空白を除いた文字数を 500 で割り、切り上げる。最小は 1 分
- 関連記事は、タグが 1 つ以上同じ記事のうち、同じタグの数が多い順 (同数なら公開日が新しい順) に 3 件。自分自身は除く。該当がなければ「関連記事」の枠ごと出さない。カードは全体が記事へのリンクで、「記事を読む」の案内は付かない
- 本文の見た目 (見出し、表、コード、画像など) は `MarkdownContent` が決める。表は表の中で横にスクロールし、ページ幅を広げない。表とコードブロックは、横にスクロールできるとき、はみ出している側の端に影を出す
- 本文の表とコードブロックは、Tab でフォーカスが止まる (`tabindex="0"`)。はみ出して横にスクロールするときに、キーボードだけでスクロールできるようにするためで、はみ出していないものにも付く
- パンくずの項目 (名前とパス) は 1 つの並びから作り、画面と、構造化データ (JSON-LD) の `BreadcrumbList` の両方に使う。JSON-LD の URL は `https://nagiyu.com` を前置した絶対 URL
- 長い題名はパンくずの中で折り返し、スマホでもページ幅を広げない
- `BlogPosting` の構造化データ (JSON-LD) も埋め込む
- ページのタイトルは「{記事の題名} - nagiyu」。canonical、OGP、Twitter カードは記事から作り、画像は共通の `/og-default.png`

## 状態

- 存在しない slug (リダイレクトする旧 URL を除く) は、記事のページとして描かず、[404 画面](./not-found.md)を返す
- 読み込み中の表示はない。記事はビルド時に取り込まれる

## 操作

| 操作 | 結果 |
|---|---|
| パンくずの「ホーム」 | [ホーム画面](./home.md)を開く。クライアントで遷移する |
| パンくずの「技術記事」 | [技術記事一覧画面](./tech.md)を開く。クライアントで遷移する |
| 著者名 | [About 画面](./about.md)を開く |
| 関連記事のカード | その記事の詳細画面を開く。ページ全体を読み込み直さず、クライアントで遷移する |

- API は呼ばない。本文中のリンクは Markdown に書かれたもので、画面は何も加えない

## 画面の見た目

### 通常表示

更新日・カテゴリ・タグがある記事の先頭 (`jest-coverage-threshold`)。

| スマホ | PC |
|---|---|
| ![記事詳細画面 通常表示 (スマホ)](../../images/screen/tech-article-default-mobile.png) | ![記事詳細画面 通常表示 (PC)](../../images/screen/tech-article-default-desktop.png) |

### 関連記事

記事の末尾。タグが共通する 3 件が並ぶ。

| スマホ | PC |
|---|---|
| ![記事詳細画面 関連記事 (スマホ)](../../images/screen/tech-article-related-mobile.png) | ![記事詳細画面 関連記事 (PC)](../../images/screen/tech-article-related-desktop.png) |

## つながり

```mermaid
flowchart TD
    D[(記事の Markdown<br/>ビルド時に読み込む)] --> A[記事詳細画面]
    L[技術記事一覧画面] --> A
    H[ホーム画面] --> A
    R[旧 URL] -->|リダイレクト| A
    A -->|関連記事| A
    A -->|著者名| B[About 画面]
    X[存在しない slug] --> N[404 画面]
```

## 確かめること

| 成り立つこと | 担保する場所 |
|---|---|
| 内容を引き継いだ記事がある旧 URL を開くと、その記事が表示される | E2E テスト |
| 存在しない slug を開くと、404 画面になる | E2E テスト |

## 理由

- [タグ](../term/tag.md)と[カテゴリ](../term/category.md)は、記事の分類を示す非リンクのラベルにする。専用の集約ページへはリンクしない。集約ページを持たない理由は[目的](../../requirements/purpose.md)にある
