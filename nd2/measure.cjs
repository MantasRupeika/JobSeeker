/* Reproducible metrics. Threshold-zero messages are numeric probes ONLY. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { createRequire } = require('node:module');
const { Linter } = require('eslint');
const sonarjs = require('eslint-plugin-sonarjs');
const parser = require('@babel/parser');
const platoRequire = createRequire(require.resolve('es6-plato'));
const escomplex = platoRequire('typhonjs-escomplex');
const root = path.resolve(__dirname, '..');
process.chdir(root);
const outIndex = process.argv.indexOf('--out');
const out = path.resolve(root, outIndex < 0 ? 'nd2/runs/current' : process.argv[outIndex + 1]);
fs.mkdirSync(out, { recursive: true });
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const files = ['frontend/job-search.js', 'backend/routes/jobs.js', 'backend/validation/cv.js', 'backend/routes/cv.js'];
const staticRules = {
  complexity: ['warn', { max: 15, variant: 'classic' }],
  'sonarjs/cognitive-complexity': ['warn', 10],
  'max-lines-per-function': ['warn', { max: 40, skipBlankLines: true, skipComments: true, IIFEs: false }],
  'sonarjs/no-identical-functions': 'warn',
  'sonarjs/no-collapsible-if': 'warn',
  'no-unreachable': 'error', 'no-dupe-args': 'error', 'no-constant-condition': 'warn'
};
const base = { languageOptions: { ecmaVersion: 2022, sourceType: 'script' }, plugins: { sonarjs } };
const linter = new Linter();
function functionNodes(ast) {
  const functions = [];
  function walk(node, parent) {
    if (!node || typeof node !== 'object') return;
    if (/^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression|ObjectMethod|ClassMethod)$/.test(node.type)) {
      functions.push({ name: node.id?.name || (parent?.type === 'VariableDeclarator' ? parent.id.name : undefined) ||
        (parent?.type === 'CallExpression' ? (parent.callee.property?.name || parent.callee.name || 'callback') : 'anonymous'),
        line: node.loc.start.line, column: node.loc.start.column + 1, endLine: node.loc.end.line, cc: 0, cognitive: 0 });
    }
    for (const [key, val] of Object.entries(node)) {
      if (['loc','tokens','comments'].includes(key)) continue;
      if (Array.isArray(val)) val.forEach(child => walk(child, node));
      else if (val && typeof val === 'object') walk(val, node);
    }
  }
  walk(ast); return functions;
}
const results = [];
for (const file of files) {
  const code = fs.readFileSync(file, 'utf8');
  const ast = parser.parse(code, { sourceType: 'unambiguous' });
  const functions = functionNodes(ast);
  const probes = linter.verify(code, [{ ...base, rules: {
    complexity: ['warn', { max: 0, variant: 'classic' }], 'sonarjs/cognitive-complexity': ['warn', 0]
  } }], { filename: file });
  for (const msg of probes) {
    if (msg.fatal) throw new Error(`${file}: ${msg.message}`);
    const candidates = functions.filter(fn => fn.line === msg.line).sort((a,b) => Math.abs(a.column-msg.column)-Math.abs(b.column-msg.column));
    const fn = candidates[0];
    if (!fn) throw new Error(`Unmatched metric ${file}:${msg.line}: ${msg.message}`);
    const metric = msg.ruleId === 'complexity' ? 'cc' : 'cognitive';
    const match = msg.ruleId === 'complexity' ? msg.message.match(/complexity of (\d+)/) : msg.message.match(/from (\d+) to/);
    if (!match) throw new Error(`Unrecognized metric message: ${msg.message}`);
    fn[metric] = Number(match[1]);
  }
  if (functions.some(fn => fn.cc === 0)) throw new Error(`Missing CC probe: ${file}`);
  const findings = linter.verify(code, [{ ...base, rules: staticRules }], { filename: file });
  if (findings.some(m => m.fatal)) throw new Error(`Static analysis failed: ${file}`);
  // This is the EXACT es6-plato 1.2.3 complexity engine; only the parser is
  // supplied explicitly, as in ND1, to support current JavaScript syntax.
  const rawMI = escomplex.analyzeModuleAST(ast);
  if (!Number.isFinite(rawMI.maintainability)) throw new Error(`Invalid MI: ${file}`);
  const stats = rows => ({ functions: rows.length, ccMax: Math.max(...rows.map(f=>f.cc)), ccSum: rows.reduce((a,f)=>a+f.cc,0),
    cognitiveMax: Math.max(...rows.map(f=>f.cognitive)), cognitiveSum: rows.reduce((a,f)=>a+f.cognitive,0) });
  const selected = file.startsWith('frontend/') ? functions.filter(fn=>['loadJobs','fetchAllJobs'].includes(fn.name)) : functions;
  results.push({ file, sha256: crypto.createHash('sha256').update(code).digest('hex'),
    mi171: rawMI.maintainability, mi100: rawMI.maintainability * 100 / 171,
    engineCC: rawMI.methodAggregate.cyclomatic, logicalLines: rawMI.methodAggregate.sloc.logical,
    allFunctions: stats(functions), selectedFunctions: stats(selected), functions, findings });
  fs.writeFileSync(path.join(out, file.replaceAll('/', '_') + '.plato.json'), JSON.stringify(rawMI, null, 2));
}
const all = results.flatMap(r=>r.functions);
const report = {
  head: git('rev-parse','HEAD'), tree: git('rev-parse','HEAD^{tree}'), status: git('status','--porcelain=v1'),
  node: process.version, tools: { eslint: require('eslint/package.json').version, sonarjs: require('eslint-plugin-sonarjs/package.json').version,
    plato: require('es6-plato/package.json').version, engine: platoRequire('typhonjs-escomplex/package.json').version,
    parser: require('@babel/parser/package.json').version },
  method: 'ESLint classic CC; SonarJS per-function cognitive; es6-plato engine + Babel AST, default newmi:false, 0-171; static findings only from nonzero production thresholds.',
  staticRules, files: results,
  totals: { functions: all.length, ccMax: Math.max(...all.map(f=>f.cc)), ccSum: all.reduce((a,f)=>a+f.cc,0),
    cognitiveMax: Math.max(...all.map(f=>f.cognitive)), cognitiveSum: all.reduce((a,f)=>a+f.cognitive,0), findings: results.reduce((a,r)=>a+r.findings.length,0) }
};
fs.writeFileSync(path.join(out,'metrics.json'), JSON.stringify(report,null,2));
const rows = results.map(r=>`| ${r.file} | ${r.allFunctions.ccMax} | ${r.allFunctions.ccSum} | ${r.allFunctions.cognitiveMax} | ${r.allFunctions.cognitiveSum} | ${r.mi171.toFixed(2)} | ${r.findings.length} |`).join('\n');
fs.writeFileSync(path.join(out,'metrics.md'), `# Faktiniai matavimai\n\nHEAD: ${report.head}\n\n| Failas | CC max | CC suma | Cognitive max | Cognitive suma | MI /171 | Radiniai |\n|---|---:|---:|---:|---:|---:|---:|\n${rows}\n\nFrontend pilno failo metrikos apima visas funkcijas. Pasirinktų loadJobs ir helperių sritis atskirai pateikta JSON.\n`);
console.log(JSON.stringify({ head: report.head, totals: report.totals, files: results.map(({file,mi171,allFunctions,selectedFunctions,findings})=>({file,mi171,allFunctions,selectedFunctions,findings:findings.length})) },null,2));
