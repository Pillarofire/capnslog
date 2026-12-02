import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kinds } from '../../web/blocks.js';

class Element {
  constructor(tag) {
    this.tag = tag;
    this.children = [];
    this.listeners = {};
    this.attributes = {};
    this.scrollTop = 0;
    this.scrollLeft = 0;
  }
  append(...children) { this.children.push(...children.flatMap((c) => c.tag === 'fragment' ? c.children : [c])); }
  replaceChildren(...children) { this.children = []; this.append(...children); }
  setAttribute(name, value) { this.attributes[name] = value; }
  addEventListener(name, fn) { this.listeners[name] = fn; }
  get textContent() { return this._text ?? this.children.map((c) => c.textContent).join(''); }
  set textContent(value) { this._text = value; this.children = []; }
}

globalThis.document = {
  createElement: (tag) => new Element(tag),
  createDocumentFragment: () => new Element('fragment'),
  createTextNode: (text) => ({ textContent: text }),
};

test('REPL highlights saved and edited JavaScript without executing it', () => {
  const body = new Element('div');
  const entry = { d: { code: 'const x = "<tag>";\n', out: '' } };
  let changes = 0;
  kinds.repl.render(body, entry, { settings: () => ({ code: true }), change: () => changes++ });
  const [editor, row, out] = body.children;
  const [backdrop, input] = editor.children;
  assert.equal(backdrop.attributes['aria-hidden'], 'true');
  assert.equal(backdrop.textContent, entry.d.code + ' ');
  assert.deepEqual(backdrop.children.filter((c) => c.className).map((c) => [c.className, c.textContent]),
    [['tok-kw', 'const'], ['tok-str', '"<tag>"']]);
  assert.equal(changes, 0);

  input.value = '1 + 2';
  input.listeners.input();
  assert.equal(entry.d.code, '1 + 2');
  assert.equal(backdrop.textContent, '1 + 2');
  assert.equal(out.textContent, '');
  input.scrollTop = 12;
  input.scrollLeft = 7;
  input.listeners.scroll();
  assert.equal(backdrop.scrollTop, 12);
  assert.equal(backdrop.scrollLeft, 7);
  row.children[0].onclick();
  assert.match(entry.d.out, /← 3/);
  row.children[1].onclick();
  assert.equal(entry.d.out, '');
});

test('disabled REPL does not execute code', () => {
  const body = new Element('div');
  const entry = { d: { code: '1 + 2', out: '' } };
  kinds.repl.render(body, entry, { settings: () => ({ code: false }), change: () => {} });
  body.children[1].children[0].onclick();
  assert.match(body.children[2].textContent, /Code cells are disabled/);
  assert.equal(entry.d.out, '');
});
