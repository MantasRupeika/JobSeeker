const fs = require('node:fs');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');
const root = path.resolve(__dirname,'..');
const label = process.argv[2] || 'current';
if (!/^[a-zA-Z0-9_-]+$/.test(label)) throw new Error('Use a simple run label');
const out = path.join(root,'nd2','runs',label);
fs.mkdirSync(out,{recursive:true});
const jest = require.resolve('jest/bin/jest');
const commandLog = [];
function run(name,args,extraEnv={}) {
  commandLog.push({ name, executable: process.execPath, args, cwd: root, env: extraEnv });
  const r = spawnSync(process.execPath,args,{cwd:root,env:{...process.env,...extraEnv},encoding:'utf8'});
  fs.writeFileSync(path.join(out,name+'.log'), (r.stdout||'')+(r.stderr||''));
  console.log(`${name}: exit ${r.status}`);
  if (r.status !== 0) { console.error(r.stdout,r.stderr); throw new Error(`${name} failed; see saved log`); }
}
run('unit-tests',[jest,'--config','nd2/jest.config.cjs','--runInBand','--json','--outputFile',path.join(out,'tests.json')], {ND2_COVERAGE_DIR:path.join(out,'coverage')});
run('legacy-tests',[jest,'--config','nd2/jest.legacy.cjs','--runInBand','--json','--outputFile',path.join(out,'legacy-tests.json'),'--silent']);
run('metrics',['nd2/measure.cjs','--out',out]);
const coverage = JSON.parse(fs.readFileSync(path.join(out,'coverage','coverage-summary.json'),'utf8'));
fs.writeFileSync(path.join(out,'commands.json'),JSON.stringify(commandLog,null,2));
fs.writeFileSync(path.join(out,'run.json'),JSON.stringify({head:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),node:process.version,label,coverage:coverage.total},null,2));
console.log(`Saved ${out}; coverage: ${JSON.stringify(coverage.total)}`);
