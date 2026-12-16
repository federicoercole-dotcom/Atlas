// Controllo del codice. Lavora su app.js (i moduli di src/ condividono un solo spazio di nomi)
// e riporta ogni problema al modulo e alla riga di src/ dove va corretto.
//   node tools/lint.mjs          errori: variabili inesistenti, inutilizzate, chiavi doppie, codice irraggiungibile…
//   node tools/lint.mjs --deps   per ogni modulo, da quali altri moduli prende funzioni e costanti
import { Linter, SourceCode } from 'eslint';
import globals from 'globals';
import fs from 'fs';
import path from 'path';

const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

const RULES = {
  'no-undef': 'error', 'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
  'no-redeclare': 'error', 'no-dupe-keys': 'error', 'no-unreachable': 'error', 'no-const-assign': 'error',
  'no-self-assign': 'error', 'no-dupe-else-if': 'error', 'no-duplicate-case': 'error', 'no-unsafe-finally': 'error',
  'use-isnan': 'error', 'valid-typeof': 'error', 'no-func-assign': 'error', 'no-cond-assign': ['error', 'except-parens'],
  'no-loss-of-precision': 'error', 'no-sparse-arrays': 'error', 'no-self-compare': 'error',
  'no-constant-binary-expression': 'error', 'no-shadow-restricted-names': 'error', 'no-unused-labels': 'error',
};
// globali definiti dagli altri script caricati da index.html
const SHARED = { Vault: 'readonly', Ear: 'readonly', supabase: 'readonly' };
const FILES = [
  { f: 'app.js', g: { ...globals.browser, ...SHARED } },
  { f: 'vault.js', g: globals.browser, local: true }, // dichiara Vault per gli altri file
  { f: 'listen.js', g: globals.browser, local: true }, // dichiara Ear
  { f: 'growth.js', g: globals.browser }, { f: 'courses.js', g: globals.browser },
  { f: 'config.js', g: globals.browser }, { f: 'sw.js', g: globals.serviceworker },
];

// righe di app.js → modulo di src/ (le prime 2 righe e l'ultima sono l'involucro di build.py)
const mods = fs.readdirSync(path.join(ROOT, 'src')).filter(n => /^\d{3}-[a-z0-9-]+\.js$/.test(n)).sort();
const map = []; let at = 3;
for (const n of mods) { const k = rd('src/' + n).replace(/\n$/, '').split('\n').length; map.push({ n, from: at, to: at + k - 1 }); at += k }
const where = line => { const m = map.find(x => line >= x.from && line <= x.to); return m ? `src/${m.n}:${line - m.from + 1}` : `app.js:${line}` };

const linter = new Linter();
if (process.argv.includes('--deps')) deps(); else lint();

function lint() {
  let n = 0;
  for (const { f, g, local } of FILES) {
    const rules = local ? { ...RULES, 'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', vars: 'local' }] } : RULES;
    const msgs = linter.verify(rd(f), [{ languageOptions: { ecmaVersion: 'latest', sourceType: 'script', globals: g }, rules }]);
    for (const m of msgs) { n++; console.log(`${f === 'app.js' ? where(m.line) : f + ':' + m.line}  ${m.message}  (${m.ruleId || 'sintassi'})`) }
  }
  if (n) { console.log(`\n${n} problemi`); process.exit(1) }
  console.log('Nessun problema in ' + FILES.length + ' file (' + mods.length + ' moduli)');
}

function deps() {
  linter.verify(rd('app.js'), [{ languageOptions: { ecmaVersion: 'latest', sourceType: 'script', globals: { ...globals.browser, ...SHARED } },
    plugins: { atlas: { rules: { deps: { create(ctx) { return { 'Program:exit'(node) {
      const sm = (ctx.sourceCode || ctx.getSourceCode()).scopeManager, out = {};
      for (const sc of sm.scopes) for (const ref of sc.references) {
        const v = ref.resolved; if (!v || !v.defs.length) continue;
        const def = v.defs[0].name.loc.start.line, use = ref.identifier.loc.start.line;
        const dm = where(def).split(':')[0], um = where(use).split(':')[0];
        if (dm !== um && v.scope.block.type === 'BlockStatement' && v.scope.upper?.type === 'global') (out[um] ??= {})[dm] = ((out[um] ??= {})[dm] || 0) + 1;
      }
      for (const m of Object.keys(out).sort()) console.log(m.replace('src/', '') + '  ←  ' + Object.entries(out[m]).sort((a, b) => b[1] - a[1]).map(([k, c]) => k.replace('src/', '').replace('.js', '') + ` (${c})`).join(', '));
    } } } } } } }, rules: { 'atlas/deps': 'error' } }]);
}
