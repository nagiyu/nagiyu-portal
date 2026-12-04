---
sources:
  - src/app/api/health/route.ts
sources_hash: ca30f0a1243f89d8416a07b38045d23445d8109df4296203ee2673f06d35a0b4
---

# システム系の API

業務の機能ではない API。死活確認だけがある。

## エンドポイント

| メソッド | パス | 権限 |
|---|---|---|
| GET | `/api/health` | なし |

## 入力と出力

- `{ status: 'ok' }` を返す。入力はない
- 他のサービスの死活確認と違い、`service`、`version`、`timestamp` は返さない
- 記事の読み込みなどは確かめず、サーバーが応答できるかだけを示す
- 画面と違い、ビルド時に固定せず、呼ばれるたびにサーバーが応答する

## エラー

- ここで返すエラーを決めていない。GET 以外のメソッドは 405

## つながり

```mermaid
flowchart TD
    M[死活確認の呼び出し元<br/>ALB のヘルスチェックなど] --> H["/api/health"]
```
