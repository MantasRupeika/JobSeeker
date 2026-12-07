/* Teaching and short commands only. Original before/after code and tools stay intact. */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const beforeSHA = 'c9d328a08c4bdb3d41038ea140d777074767a981';
const afterSHA = 'fcc0a2c172bfc0f5ade980bcbe9397ca9aa6aa0c';
const versions = [
  { name: 'PRIES', dir: path.resolve(root, '../JobSeeker-ND2-before'), sha: beforeSHA },
  { name: 'PO', dir: path.resolve(root, '../JobSeeker-ND2-after'), sha: afterSHA }
];
const env = { ...process.env, NODE_PATH: [path.join(root, 'node_modules'), process.env.NODE_PATH].filter(Boolean).join(path.delimiter) };
function git(cwd, ...args) { return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim(); }
function prepare(version) {
  if (!fs.existsSync(version.dir)) {
    git(root, 'worktree', 'add', '--detach', version.dir, version.sha);
  }
  const actual = git(version.dir, 'rev-parse', 'HEAD');
  if (actual !== version.sha) throw new Error(`${version.dir}: kitoks HEAD. Nieko neperrasiau. Tiketasi ${version.sha}, rasta ${actual}.`);
  const changes = git(version.dir, 'status', '--porcelain', '--', 'backend', 'frontend', 'nd2/tests', 'nd2/measure.cjs', 'nd2/verify.cjs', 'nd2/jest.config.cjs', 'nd2/jest.legacy.cjs');
  if (changes) throw new Error(`${version.dir}: yra pakeitimu. Matavimo nestebiu kaip originalios versijos.\n${changes}`);
}
function run(version, args) {
  const r = spawnSync(process.execPath, args, { cwd: version.dir, env, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  if (r.error || r.status !== 0) throw new Error(`${version.name}: komanda nepavyko.\n${r.error || ''}\n${r.stdout || ''}\n${r.stderr || ''}`);
  return r;
}
function measure(version) {
  prepare(version);
  const out = path.join(version.dir, 'nd2/runs/paprastai-metrikos');
  run(version, [path.join(version.dir, 'nd2/measure.cjs'), '--out', out]);
  return JSON.parse(fs.readFileSync(path.join(out, 'metrics.json'), 'utf8'));
}
function learningReport() {
  // Educational example, not a fifth production refactoring.
  function idetiniai(a, b, c) {
    if (a) {
      if (b) {
        if (c) {
          return true;
        }
      }
    }
    return false;
  }
  function atskiri(a, b, c) {
    if (!a) return false;
    if (!b) return false;
    if (!c) return false;
    return true;
  }
  for (const a of [false, true]) for (const b of [false, true]) for (const c of [false, true]) assert.equal(idetiniai(a, b, c), atskiri(a, b, c));
  const { Linter } = require('eslint');
  const sonarjs = require('eslint-plugin-sonarjs');
  const linter = new Linter();
  const rows = [];
  for (const fn of [idetiniai, atskiri]) {
    const code = fn.toString();
    const messages = linter.verify(code, [{ languageOptions: { ecmaVersion: 2022, sourceType: 'script' }, plugins: { sonarjs }, rules: {
      complexity: ['warn', { max: 0, variant: 'classic' }], 'sonarjs/cognitive-complexity': ['warn', 0]
    } }]);
    if (messages.some(m => m.fatal)) throw new Error('Nepavyko ismatuoti mokomojo pavyzdzio');
    const cc = Number(messages.find(m => m.ruleId === 'complexity').message.match(/complexity of (\d+)/)[1]);
    const cognitive = Number(messages.find(m => m.ruleId === 'sonarjs/cognitive-complexity')?.message.match(/from (\d+) to/)?.[1] || 0);
    rows.push({ name: fn.name, cc, cognitive, code });
  }
  return { kind: 'Mokomasis pavyzdys, ne JobSeeker refaktoringas', rows, sameResultsForBooleanInputs: 8,
    tools: { eslint: require('eslint/package.json').version, sonarjs: require('eslint-plugin-sonarjs/package.json').version } };
}
function cvTable(reports) {
  const file = 'backend/validation/cv.js';
  const rows = [];
  for (let i = 0; i < reports.length; i++) {
    const measured = reports[i].files.find(f => f.file === file);
    for (const fn of measured.functions) rows.push({ Versija: versions[i].name, Funkcija: fn.name, CC: fn.cc, Cognitive: fn.cognitive });
    rows.push({ Versija: versions[i].name, Funkcija: 'VISO FAILO SUMA', CC: measured.allFunctions.ccSum, Cognitive: measured.allFunctions.cognitiveSum });
  }
  return rows;
}
function checkTests(version, full) {
  prepare(version);
  const label = full ? 'paprastai-viskas' : 'paprastai-testai';
  const out = path.join(version.dir, 'nd2/runs', label);
  fs.mkdirSync(out, { recursive: true });
  if (full) run(version, [path.join(version.dir, 'nd2/verify.cjs'), label]);
  else {
    const result = run(version, [require.resolve('jest/bin/jest'), '--config', 'nd2/jest.config.cjs', '--runInBand', '--silent', '--json', '--outputFile', path.join(out, 'tests.json'), '--coverageDirectory', path.join(out, 'coverage')]);
    fs.writeFileSync(path.join(out, 'tests.log'), result.stdout + result.stderr);
  }
  const tests = JSON.parse(fs.readFileSync(path.join(out, 'tests.json'), 'utf8'));
  const coverage = JSON.parse(fs.readFileSync(path.join(out, 'coverage/coverage-summary.json'), 'utf8')).total;
  assert.equal(tests.numFailedTests, 0);
  return { Versija: version.name, Testai: `${tests.numPassedTests}/${tests.numTotalTests}`, Eilutes: `${coverage.lines.pct} %`, Sakos: `${coverage.branches.pct} %`, Funkcijos: `${coverage.functions.pct} %` };
}
function help() {
  console.log('\nPSK ND2 PAPRASTAI\n');
  console.log('1. .\\ND2.cmd mokytis  - mazas if pavyzdys: kas yra CC ir Cognitive');
  console.log('2. .\\ND2.cmd cc       - tikro CV kodo rodikliai PRIES ir PO');
  console.log('3. .\\ND2.cmd testai   - tie patys 124 testai abiem versijoms');
  console.log('4. .\\ND2.cmd viskas   - visi testai ir 4 kokybes rodikliai');
  console.log('\nTrumpas paaiskinimas: nd2/PAPRASTAI.html');
  console.log('Programos kodo ir Git saku sios komandos nekeicia. Jei truksta demonstraciniu worktree aplanku, juos sukuria atskirai.\n');
}
async function main() {
  const command = process.argv[2];
  if (!command) return help();
  console.log(`Node ${process.version}; palyginimas ${beforeSHA.slice(0,7)} / ${afterSHA.slice(0,7)}.\n`);
  if (command === 'mokytis') {
    const report = learningReport();
    for (const row of report.rows) console.log(row.name + ':\n' + row.code + '\n');
    console.table(report.rows.map(({ name, cc, cognitive }) => ({ Pavyzdys: name, CC: cc, Cognitive: cognitive })));
    console.log('CC: abiejuose 3 if + pradinis 1 = 4.');
    console.log('Cognitive: vienas i kita ideti if siame pavyzdyje duoda 6, atskiri if - 3.');
    console.log('Patikrintos visos 8 true/false kombinacijos: rezultatai vienodi.');
    fs.mkdirSync(path.join(root, 'nd2/runs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'nd2/runs/mokomasis-pavyzdys.json'), JSON.stringify(report, null, 2));
    return;
  }
  if (command === 'cc') {
    const reports = versions.map(measure);
    console.log('TIKRAS FAILAS: backend/validation/cv.js\n');
    console.table(cvTable(reports));
    console.log('Paaiskinimas: tris panasius CV lauku tikrinimus pakeiteme viena bendra funkcija.');
    console.log('Naujos pagalbines funkcijos neslepiame: ji irgi pamatuota ir itraukta i suma.');
    return;
  }
  if (['testai', 'viskas'].includes(command)) {
    console.log('Paleidziami tie patys testai abiem issaugotoms kodo versijoms...');
    console.table(versions.map(v => checkTests(v, command === 'viskas')));
    console.log('100 % taikoma pasirinktai sričiai, ne visai programai.');
    if (command === 'viskas') {
      console.log('\nPapildomai praejo po 107 esamus projekto testus.\n');
      const reports = versions.map(v => JSON.parse(fs.readFileSync(path.join(v.dir, 'nd2/runs/paprastai-viskas/metrics.json'), 'utf8')));
      const table = [];
      for (let i = 0; i < reports[0].files.length; i++) for (let j = 0; j < reports.length; j++) {
        const f = reports[j].files[i]; table.push({ Failas: f.file, Versija: versions[j].name, 'CC max': f.allFunctions.ccMax,
          'Cognitive max': f.allFunctions.cognitiveMax, 'MI /171': f.mi171.toFixed(2), Radiniai: f.findings.length });
      }
      console.table(table);
      console.log('Cia viso failo funkciju maksimumai. Visos sumos ir pilni rezultatai liko nd2/runs/paprastai-viskas/metrics.json.');
    }
    return;
  }
  help(); throw new Error(`Nezinoma komanda: ${command}`);
}
module.exports = { learningReport, cvTable };
if (require.main === module) main().catch(error => { console.error('\n'+error.message); process.exitCode = 1; });
