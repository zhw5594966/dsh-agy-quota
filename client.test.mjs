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
});
