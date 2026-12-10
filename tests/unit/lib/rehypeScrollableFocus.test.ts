import rehypeScrollableFocus, { addScrollableFocus } from '@/lib/rehypeScrollableFocus';

describe('rehypeScrollableFocus', () => {
  it('pre と table に tabIndex を付け、ほかの要素には付けないこと', () => {
    const code = { type: 'element', tagName: 'code', properties: {}, children: [] };
    const pre = { type: 'element', tagName: 'pre', properties: {}, children: [code] };
    const table = { type: 'element', tagName: 'table', properties: {}, children: [] };
    const paragraph = { type: 'element', tagName: 'p', properties: {}, children: [] };
    const root = { type: 'root', children: [pre, table, paragraph] };

    addScrollableFocus(root);

    expect(pre.properties).toEqual({ tabIndex: 0 });
    expect(table.properties).toEqual({ tabIndex: 0 });
    expect(code.properties).toEqual({});
    expect(paragraph.properties).toEqual({});
  });

  it('入れ子の中の要素にも付け、すでにある属性を残すこと', () => {
    const pre = {
      type: 'element',
      tagName: 'pre',
      properties: { className: ['x'] },
      children: [],
    };
    const root = {
      type: 'root',
      children: [{ type: 'element', tagName: 'blockquote', properties: {}, children: [pre] }],
    };

    addScrollableFocus(root);

    expect(pre.properties).toEqual({ className: ['x'], tabIndex: 0 });
  });

  it('properties や children が無いノードでも落ちないこと', () => {
    const pre: { type: string; tagName: string; properties?: Record<string, unknown> } = {
      type: 'element',
      tagName: 'pre',
    };
    const root = { type: 'root', children: [{ type: 'text' }, pre] };

    addScrollableFocus(root);

    expect(pre.properties).toEqual({ tabIndex: 0 });
  });

  it('プラグインとして、木を変える関数を返すこと', () => {
    expect(rehypeScrollableFocus()).toBe(addScrollableFocus);
  });
});
