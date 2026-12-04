---
sources:
  - src/lib/content.ts
  - src/components/HomeFeaturedSection.tsx
sources_hash: 26170ce2730547dca33b6e34b9bc548e881682be14ec06f0e6acfd1329733894
---

# 特集記事

フロントマターに `featured: true` を持つ[記事](./article.md)。[ホーム画面](../screen/home.md)の「特集記事」に出る。

## 説明

- 公開日の新しい順に最大 3 件を選ぶ ([記事が公開されるまで](../flow/article-publishing.md))。該当が 0 件でも例外にならず、トップページの「特集記事」の枠ごと出さない
- 特集かどうかは、トップページのカードのバッジ「特集」以外には現れない。一覧や記事詳細では、特集の記事も通常の記事と同じ見た目
- 特集の記事も「最新の技術記事」の対象で、新しければそちらにも出る
