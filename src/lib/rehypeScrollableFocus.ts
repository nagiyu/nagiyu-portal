/** 変換後の HTML の木 (hast) のうち、この処理が見る部分 */
interface HastNode {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

/** 本文の中で、はみ出すと要素の中で横にスクロールする要素 */
const SCROLLABLE_TAG_NAMES: ReadonlySet<string> = new Set(['pre', 'table']);

/**
 * 横にスクロールする要素に `tabindex="0"` を付ける。
 *
 * スクロールする領域にフォーカスできないと、キーボードだけでは隠れた部分を読めないブラウザがある。
 * はみ出すかどうかは画面幅で変わり、変換の時点では分からないため、対象の要素すべてに付ける。
 */
export function addScrollableFocus(node: HastNode): void {
  if (node.type === 'element' && node.tagName != null && SCROLLABLE_TAG_NAMES.has(node.tagName)) {
    node.properties = { ...node.properties, tabIndex: 0 };
  }
  node.children?.forEach(addScrollableFocus);
}

/** `addScrollableFocus` を rehype のプラグインとして使う */
export default function rehypeScrollableFocus() {
  return addScrollableFocus;
}
