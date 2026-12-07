/* Runs the real, unchanged backend/server.js with a demo-only SQLite module.
   No connection to backend/data/jobfinder.db is opened. */
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const { DatabaseSync } = require('node:sqlite');
const toolRoot = path.resolve(__dirname, '..');
const root = path.resolve(process.argv[2] || toolRoot);
const port = Number(process.argv[3] || 3102);
if (![3101,3102].includes(port)) throw new Error('Demo ports: 3101 before, 3102 after');
if (!fs.existsSync(path.join(root,'backend','server.js'))) throw new Error('Not a JobSeeker checkout');
process.env.NODE_PATH = [path.join(toolRoot,'node_modules'), process.env.NODE_PATH].filter(Boolean).join(path.delimiter);
Module._initPaths();
const dataDir = path.join(__dirname,'demo-data',String(port));
fs.mkdirSync(dataDir,{recursive:true});
const dbPath = path.join(dataDir,'jobfinder-demo.db');
const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;');
const databaseModule = path.join(root,'backend','db','database.js');
require.cache[databaseModule] = { id: databaseModule, filename: databaseModule, loaded:true, exports:db };
require(path.join(root,'backend','db','migrations.js')).runMigrations();
if (!db.prepare('SELECT id FROM users WHERE email = ?').get('nd2@example.test')) {
  const hash = require('bcrypt').hashSync('Nd2-demo-2026!',10);
  db.prepare('INSERT INTO users (email,password,name) VALUES (?,?,?)').run('nd2@example.test',hash,'Mantas ND2');
}
if (!db.prepare('SELECT COUNT(*) AS count FROM jobs').get().count) {
  const insert = db.prepare('INSERT INTO jobs (title,company,address,lat,lng,salary_min,salary_max,job_type,url,scraped_at) VALUES (?,?,?,?,?,?,?,?,?,?)');
  insert.run('JavaScript programuotojas','ND2 demonstracija','Vilnius',54.6872,25.2797,1800,2600,'full-time','https://example.test/jobs/1','2026-12-01 12:00:00');
  insert.run('Testuotojas','ND2 demonstracija','Kaunas',54.8985,23.9036,1400,2100,'contract','https://example.test/jobs/2','2026-12-01 11:00:00');
  insert.run('Skelbimas be vietovės','ND2 demonstracija',null,null,null,1200,1900,'full-time','https://example.test/jobs/3','2026-12-01 10:00:00');
}
process.env.PORT = String(port);
process.env.JWT_SECRET = 'nd2-local-demo-only-2026-isolated';
process.chdir(root);
console.log(`ND2 demo checkout: ${root}\nIsolated SQLite: ${dbPath}\nOpen http://localhost:${port}/`);
require(path.join(root,'backend','server.js'));
