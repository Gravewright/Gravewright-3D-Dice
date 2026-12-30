import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import messages from '../src/messages.js';

// What the texts look like on a screen is checked in tests/localization.py.
test('private language catalogs have complete keys and preserve parameter contracts', () => {
 assert.deepEqual(Object.keys(messages).sort(), ['en', 'es', 'pt-BR']);
 const keys = Object.keys(messages.en).sort();
 assert.ok(keys.length > 0);
 for (const [locale, catalog] of Object.entries(messages)) {
  assert.deepEqual(Object.keys(catalog).sort(), keys, `${locale} key parity`);
  for (const key of keys) {
   assert.equal(typeof catalog[key], 'string');
   assert.ok(catalog[key].trim(), `${locale}: ${key} is not blank`);
   const parameters = value => [...value.matchAll(/\{([A-Za-z_][A-Za-z0-9_.]*|\d+)\}/g)].map(match => match[1]).sort();
   assert.deepEqual(parameters(catalog[key]), parameters(messages.en[key]), `${locale}: ${key} parameters`);
  }
 }
});

test('every text of the interface comes from the catalog', () => {
 const root = join(import.meta.dirname, '../src');
 const source = readdirSync(root).filter(name => name.endsWith('.js') && name !== 'messages.js').map(name => readFileSync(join(root, name), 'utf8')).join('\n');
 const used = new Set([...source.matchAll(/'((?:customize|appearance|actions|status|links)\.[a-z_]+)'/g)].map(match => match[1]));
 assert.deepEqual([...used].sort(), Object.keys(messages.en).sort());
});
