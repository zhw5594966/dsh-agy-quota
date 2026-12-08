import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('./client.js', import.meta.url), 'utf8');
test('client syntax, module registration and slot wiring', () => {
  let module;
  new vm.Script(source, {filename:'client.js'}).runInNewContext({window:{__ModuleLoader__:{load(value){module=value;}}}});
  assert.equal(module.id, 'dsh-agy-quota');
  const plugin=module.factory(name => name==='react' ? {createElement(){}} : name==='react-dom' ? {createPortal(){}} : assert.fail(`unexpected import ${name}`));
  const entries=[];
  plugin.apply({effect(){},locale:{bind:()=>x=>x},get:()=>({rpc:{}}),slots:{inject(name,fn){fn()},register(meta,component){entries.push({meta,component})}}});
  assert.deepEqual(entries.map(x=>x.meta.name), ['settings.section','settings.section.icon','plugins.bundle.config','conversation.input.right']);
  assert.equal(entries[1].meta.id,'agy-quota');
  assert.ok(entries.every(x=>typeof x.component==='function'));
});
test('opaque theme surfaces and regression guards', () => {
  for(const invalid of ['--dsw-alias-bg-l1','--dsw-alias-bg-l2','--dsw-alias-bg-l3','--dsw-alias-border-default','--dsw-alias-text-primary']) assert.ok(!source.includes(invalid), invalid);
  for(const token of ['--dsw-alias-bg-layer-1','--dsw-alias-bg-module-platform','--dsw-alias-bg-overlay','--dsw-alias-button-floating-fill','--dsw-alias-button-floating-hover','--dsw-alias-label-primary','--dsw-alias-label-secondary','--dsw-alias-border-l2']) assert.match(source,new RegExp(`var\\(${token},#[0-9a-f]+\\)`));
  for(const part of ['.agyq-pop{','.agyq-card,.agyq-preferences{','.agyq-track{','.agyq button,.agyq select{']) { const rule=source.slice(source.indexOf(part),source.indexOf('}',source.indexOf(part))); assert.match(rule,/background:var\(--aq-[\w-]+,#[0-9a-f]+\)/); }
  assert.match(source,/body\[data-ds-dark-theme\]/); assert.match(source,/createPortal\(pop,document\.body\)/); assert.match(source,/getBoundingClientRect/); assert.match(source,/pointerdown/); assert.match(source,/Escape/);
  assert.match(source,/agyq-stale/); assert.match(source,/agyq-notice/); assert.match(source,/cachedHint/);
  assert.match(source,/agyq-current/); assert.match(source,/matchActiveGroup/);
});

test('composer indicator scopes quota to active model group and prioritizes it in popover', () => {
  const sampleSnapshot = {
    status: 'ok',
    plan: 'Pro',
    stale: false,
    updatedAt: '2026-12-08T02:30:00.000Z',
    windows: [
      { name: 'Gemini Models', kind: 'weekly', remainingFraction: 0.62, resetTime: '2026-12-13T08:27:12.000Z' },
      { name: 'Gemini Models', kind: 'session', remainingFraction: 0.97, resetTime: '2026-12-08T07:25:24.000Z' },
      { name: 'Claude and GPT models', kind: 'weekly', remainingFraction: 0.25, resetTime: '2026-12-11T15:02:46.000Z' },
      { name: 'Claude and GPT models', kind: 'session', remainingFraction: 1, resetTime: null },
    ],
  };

  function renderComposer({ current, mode = 'agy', open = false, snapshot = sampleSnapshot }) {
    let module;
    new vm.Script(source, { filename: 'client.js' }).runInNewContext({
      window: { __ModuleLoader__: { load(value) { module = value; } } },
      document: { body: 'BODY' },
    });
    const states = [
      { snapshot, preferences: { mode, interval: 60 }, error: false },
      false, // refreshing
      open,  // open
      { left: 10, top: 10 }, // position
    ];
    let idx = 0;
    const ReactStub = {
      Fragment: Symbol('Fragment'),
      createElement(type, props, ...children) { return { type, props: props || {}, children: children.flat() }; },
      useState() { return [states[idx++], () => {}]; },
      useCallback(fn) { return fn; },
      useEffect() {},
      useLayoutEffect() {},
      useRef(v) { return { current: v }; },
      useSyncExternalStore(_sub, getSnap) { return getSnap(); },
    };
    const plugin = module.factory(name =>
      name === 'react' ? ReactStub
      : name === 'react-dom' ? { createPortal(node) { return node; } }
      : assert.fail(`unexpected import ${name}`)
    );
    let ComposerComponent;
    plugin.apply({
      effect() {},
      locale: { bind: () => key => key },
      get: () => ({ rpc: { call: async () => ({ ok: true, value: { snapshot, preferences: { mode, interval: 60 } } }) } }),
      slots: {
        inject(_name, fn) { fn(); },
        register(meta, component) { if (meta.name === 'conversation.input.right') ComposerComponent = component; },
      },
    });
    const tree = ComposerComponent({
      rpc: {},
      t: k => k,
      directory: { subscribe: () => () => {}, getSnapshot: () => ({ current }) },
    });
    return tree;
  }

  function findNodes(node, pred, out = []) {
    if (!node || typeof node !== 'object') return out;
    if (pred(node)) out.push(node);
    for (const c of node.children || []) findNodes(c, pred, out);
    return out;
  }

  // 1. Gemini model selected -> shows Gemini group min (62%, good), NOT Claude 25%
  const geminiTree = renderComposer({ current: { provider: 'agy-acp', model: 'gemini-4-neon' } });
  const geminiBtn = findNodes(geminiTree, n => n.type === 'button' && n.props.className === 'agyq-badge')[0];
  assert.ok(geminiBtn);
  assert.ok(geminiBtn.children.includes('AGY 62%'), `expected AGY 62%, got ${JSON.stringify(geminiBtn.children)}`);
  assert.equal(geminiBtn.children[0].props['data-level'], 'good');
  assert.equal(geminiBtn.props.title, 'Gemini Models');

  // 2. Claude model selected + popover open -> shows Claude group min (25%, warn) and sorts Claude card first
  const claudeTree = renderComposer({ current: { provider: 'agy-acp', model: 'claude-opus-5-5' }, open: true });
  const claudeBtn = findNodes(claudeTree, n => n.type === 'button' && n.props.className === 'agyq-badge')[0];
  assert.ok(claudeBtn.children.includes('AGY 25%'));
  assert.equal(claudeBtn.children[0].props['data-level'], 'warn');
  const contentsEl = findNodes(claudeTree, n => typeof n.type === 'function')[0];
  const contentsTree = contentsEl.type(contentsEl.props);
  const cards = findNodes(contentsTree, n => n.type === 'section' && n.props.className === 'agyq-card');
  assert.deepEqual(cards.map(c => c.props.key), ['Claude and GPT models', 'Gemini Models']);
  assert.equal(cards[0].props['data-active'], 'true');
  assert.equal(cards[1].props['data-active'], undefined);

  // 3. Always mode on non-agy provider -> falls back to global minimum (25%)
  const alwaysTree = renderComposer({ current: { provider: 'deepseek', model: 'deepseek-chat' }, mode: 'always' });
  const alwaysBtn = findNodes(alwaysTree, n => n.type === 'button' && n.props.className === 'agyq-badge')[0];
  assert.ok(alwaysBtn.children.includes('AGY 25%'));
  assert.equal(alwaysBtn.props.title, undefined);
});
