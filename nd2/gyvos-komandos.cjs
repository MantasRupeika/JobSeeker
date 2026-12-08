const fs=require('node:fs');
const path=require('node:path');
const here=__dirname;
const before=JSON.parse(fs.readFileSync(path.join(here,'evidence/before/metrics.json'),'utf8'));
const after=JSON.parse(fs.readFileSync(path.join(here,'evidence/after/metrics.json'),'utf8'));
const terms=JSON.parse(fs.readFileSync(path.join(here,'terminai.json'),'utf8'));
const files=[
 ['CV laukų tikrinimas','backend/validation/cv.js','validateCvInput ir nauja validateTextOrArray'],
 ['CV atsakymų formavimas','backend/routes/cv.js','GET, POST, PUT, DELETE funkcijos ir nauja toCv'],
 ['Darbo skelbimų puslapis','frontend/job-search.js','loadJobs, nauja fetchAllJobs ir visos kitos šio failo funkcijos'],
 ['Darbo skelbimų filtrai','backend/routes/jobs.js','GET handleris, map callback ir naujos filtrų/puslapių funkcijos']
];
const command=(tag,file,json=false)=>`git show ${tag}:${file} | node node_modules/eslint/bin/eslint.js --stdin --stdin-filename ${file} --no-config-lookup --plugin sonarjs --rule 'complexity: ["warn", 0]' --rule 'sonarjs/cognitive-complexity: ["warn", 0]'${json?' --format json':''}`;
const setup=String.raw`cd "C:\Users\manta\Documents\ChatGPT\Studijos\JobSeeker"
$env:Path = 'C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1130-87-0_26.1130.87.0_x64__3k8sg7r9htsxt\dependencies\node\bin;' + $env:Path
node --version
node node_modules/eslint/bin/eslint.js --version
node -p "require('eslint-plugin-sonarjs/package.json').version"`;
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const box=text=>`<div class="command"><button type="button" class="copy">Kopijuoti komandą</button><pre><code>${esc(text)}</code></pre></div>`;
const table=rows=>'<div class="wide"><table>'+rows.map((r,i)=>'<tr>'+r.map(v=>`<${i?'td':'th'}>${esc(v)}</${i?'td':'th'}>`).join('')+'</tr>').join('')+'</table></div>';
const explanations={
 'backend/validation/cv.js':{
  commit:'c947a9a3ebdedf67e35f3accfcc8efb73da7c29b',
  purpose:'Šis failas tikrina vartotojo įvestus CV duomenis ir surenka klaidų pranešimus.',
  before:'Patirties (experience), išsilavinimo (education) ir įgūdžių (skills) laukams buvo trys beveik vienodi tikrinimo blokai. Visur tikrinome tą pačią taisyklę: pateikta reikšmė turi būti tekstas arba masyvas, o tekstas negali viršyti 5000 simbolių. Šie trys laukai neprivalomi.',
  after:'Vienodą tikrinimą perkėlėme į validateTextOrArray. Tai pagalbinė funkcija: jai perduodame reikšmę, lauko pavadinimą ir klaidų sąrašą. Ji patikrina vieną lauką. Pagrindinė validateCvInput ją iškviečia tris kartus:',
  code:"validateTextOrArray(experience, 'experience', errors);\nvalidateTextOrArray(education, 'education', errors);\nvalidateTextOrArray(skills, 'skills', errors);",
  benefit:'DRY reiškia „nekartok savęs“. Dabar bendra taisyklė parašyta vienoje vietoje. Jeigu ateityje ji keistųsi, nereikėtų taisyti trijų kopijų.',
  preserved:'Tikrinimo taisyklės, klaidų tekstai ir jų eilės tvarka išliko. Vardo, el. pašto ir telefono patikros išliko. 5000 simbolių riba taikoma tekstui; tai nėra masyvo elementų skaičiaus riba.',
  metric:'Prieš validateCvInput turėjo CC 26 ir Cognitive 26. Po jos CC 11 ir Cognitive 8, o naujos pagalbinės funkcijos CC 6 ir Cognitive 5. Viso failo suma yra CC 17 ir Cognitive 13. Gynime parodyk abi funkcijas.',
  defense:'Trims CV laukams kartojome beveik vienodą tikrinimą. Iškėliau jį į bendrą pagalbinę funkciją. Tikrinimo taisyklės ir klaidų pranešimai išliko tokie patys.'
 },
 'backend/routes/cv.js':{
  commit:'c9c0e634d7c679b07878f9b5b49539fb08b023fc',
  purpose:'Šis failas apdoroja CV užklausas: GET grąžina sąrašą, POST sukuria CV, PUT pakeičia CV, DELETE jį pašalina.',
  before:'Gaunant sąrašą, sukuriant CV ir pakeičiant CV buvo atskirai surašomi tie patys atsakymo laukai: id, vardas, el. paštas, telefonas, patirtis, išsilavinimas ir kiti. Ta pati atsakymo formavimo logika kartojosi trijose vietose.',
  after:'Sukūrėme toCv(cv). Ji iš duomenų bazės įrašo paruošia bendrus CV atsakymo laukus. Taip pat JSON.parse paverčia duomenų bazėje saugotą JSON tekstą atgal į reikšmę. Pavyzdžiui, kuriant CV dabar naudojama:',
  code:'return res.status(201).json(toCv(cv));',
  benefit:'Čia taip pat taikome DRY. Bendrus atsakymo laukus paruošia viena funkcija, todėl jų sąrašo nereikia kartoti trijose vietose.',
  preserved:'GET sąrašo atsakyme updated_at laukas išliko, o POST ir PUT atsakymuose jo ir toliau nėra. PUT ir toliau nekeičia updated_at duomenų bazėje. Šie ankstesnio elgesio skirtumai sąmoningai išlaikyti; refaktoringas jų netaiso. DELETE atsakymas nekeistas.',
  metric:'Viso failo CC suma sumažėjo nuo 36 iki 31, Cognitive suma – nuo 27 iki 21. Toliau esančios komandos parodo ir naujos toCv funkcijos sudėtingumą.',
  defense:'CV atsakymo laukus kartojome trijose vietose. Sukūriau bendrą toCv funkciją, kuri paruošia tuos laukus. Išlaikiau ankstesnius atsakymų skirtumus, nes šiame darbe keičiau kodo struktūrą.'
 },
 'frontend/job-search.js':{
  commit:'313a5384eeb52109847178e3afda95cc810bc443',
  purpose:'Šis failas valdo darbo skelbimų paieškos puslapį: filtrus, rezultatų gavimą, jų rodymą ir žemėlapio būseną.',
  before:'loadJobs vienoje vietoje valdė puslapio būseną ir pati rinko skelbimus iš pirmo bei kitų rezultatų puslapių. Joje taip pat buvo paliekami tik tinkamą vietovę turintys skelbimai.',
  after:'Skelbimų puslapių gavimą ir tą patį vietovės filtravimą perkėlėme į fetchAllJobs(filterState). loadJobs iš jos gauna skelbimus ir toliau valdo įkėlimo pranešimus, rezultatų rodymą bei klaidas. loadJobs viduje dabar yra:',
  code:'var jobs = await fetchAllJobs(filterState);',
  benefit:'Atskyrėme atsakomybes. Viena funkcija surenka duomenis, kita koordinuoja paieškos ir puslapio būseną. Tai siejasi su SRP: funkcija turi aiškią užduotį. Kode lengviau rasti duomenų gavimo dalį.',
  preserved:'Puslapiai ir toliau gaunami nuosekliai, ta pačia tvarka. Tas pats vietovės filtras išliko. Pavėluotų ankstesnių užklausų rezultatų atmetimas, klaidų apdorojimas ir puslapio pranešimai išliko.',
  metric:'loadJobs CC sumažėjo 13 → 8, Cognitive 15 → 9. Tačiau naujos fetchAllJobs CC yra 6, Cognitive 6. Šių dviejų funkcijų suma po pakeitimo: CC 14, Cognitive 15. Viso failo CC suma 117 → 118, Cognitive suma 69 → 69. Čia pagerėjo atskirų funkcijų aiškumas, o bendras Cognitive nesumažėjo. Dalį logikos perkėlėme į pagalbinę funkciją.',
  defense:'Iš loadJobs iškėliau skelbimų puslapių gavimą į fetchAllJobs. Dabar viena funkcija rūpinasi gavimu, o kita – paieškos ir puslapio būsenos valdymu. Puslapių gavimo tvarka ir filtravimas išliko. Bendras Cognitive nesumažėjo, nes logika išliko ir buvo atskirta.'
 },
 'backend/routes/jobs.js':{
  commit:'fcc0a2c172bfc0f5ade980bcbe9397ca9aa6aa0c',
  purpose:'Šis failas priima darbo skelbimų paieškos užklausą, patikrina filtrus ir iš duomenų bazės grąžina pasirinktą rezultatų puslapį.',
  before:'Viena didelė GET užklausos funkcija tikrino atlyginimą ir puslapio numerius, sudarė duomenų bazės atrankos sąlygas, vykdė užklausas ir formavo atsakymą.',
  after:'Išskyrėme tris pagalbines funkcijas. parseSalaryRange tikrina atlyginimo reikšmes ir ribas. buildJobFilters paruošia SQL atrankos sąlygas bei jų parametrus. parsePagination tikrina puslapį ir rezultatų kiekį puslapyje. Pagrindinė GET funkcija jas iškviečia ir naudoja jų rezultatus. Puslapiavimas reiškia rezultatų rodymą dalimis, pavyzdžiui, po 20 skelbimų.',
  code:'const salary = parseSalaryRange(salaryMin, salaryMax);\n// Patikrinama salary.error; toliau sudaromi filtrai.\nconst { whereClause, params } = buildJobFilters(jobType, location, salary);\nconst pagination = parsePagination(page, pageSize);',
  benefit:'Atskyrėme skirtingas užduotis ir suteikėme joms prasmingus pavadinimus. Tai siejasi su SRP ir atsakomybių atskyrimu: atlyginimo tikrinimą lengviau rasti atskirai nuo puslapiavimo.',
  preserved:'SQL atrankos sąlygos, parametrų tvarka, grąžinami laukai, klaidų pranešimai ir tikrinimo eilės tvarka išliko. Numatyta reikšmė ir toliau yra 1 puslapis ir 20 rezultatų; leidžiama 1–100 rezultatų puslapyje.',
  metric:'Pagrindinės GET funkcijos CC sumažėjo 29 → 4. Tačiau viso failo CC suma padidėjo 30 → 35, Cognitive suma 24 → 26. Naujos funkcijos turi savo bazinį CC, o pagrindinėje funkcijoje atsirado du pagalbinių funkcijų klaidų tikrinimai. Didžiausias vienos funkcijos CC sumažėjo 29 → 12, Cognitive 24 → 10. Struktūra aiškesnė, tačiau negalima sakyti, kad visi rodikliai pagerėjo.',
  defense:'Viena funkcija atliko daug skirtingų patikrų. Atlyginimo, filtrų ir puslapiavimo logiką išskyriau į atskiras funkcijas. Išlaikiau tas pačias SQL sąlygas, parametrų tvarką ir klaidų pranešimus. Vienos funkcijos sudėtingumas sumažėjo, bet viso failo sumos padidėjo.'
 }
};
function explainChange(file){
 const e=explanations[file];
 return `<div class="change-explanation"><p><a href="https://github.com/MantasRupeika/JobSeeker/commit/${e.commit}">GitHub: atverti šio failo pakeitimą prieš / po</a>. Žalia spalva rodo pridėtas eilutes, raudona – pašalintas.</p><p><b>Ką daro failas?</b> ${esc(e.purpose)}</p><p><b>Kaip buvo prieš?</b> ${esc(e.before)}</p><p><b>Ką pakeitėme?</b> ${esc(e.after)}</p><pre><code>${esc(e.code)}</code></pre><p>Tai kodo ištrauka paaiškinimui. Terminale vykdyk žemiau esančias matavimo komandas.</p><p><b>Kodėl taip aiškiau?</b> ${esc(e.benefit)}</p><p><b>Koks elgesys išliko?</b> ${esc(e.preserved)}</p><p><b>Kaip paaiškinti skaičius?</b> ${esc(e.metric)}</p><blockquote><b>Gynime gali sakyti:</b> „${esc(e.defense)}“</blockquote></div>`;
}
function functionTable(report,file){
 const f=report.files.find(f=>f.file===file);
 return table([['Funkcijos žyma','Eilutė','CC','Cognitive'],...f.functions.map(fn=>[fn.name,fn.line,fn.cc,fn.cognitive]),['Viso failo suma','',f.allFunctions.ccSum,f.allFunctions.cognitiveSum]]);
}
function extension(){
 const sections=files.map(([title,file,scope],i)=>{
  const b=before.files.find(f=>f.file===file),a=after.files.find(f=>f.file===file);
  return `<section id="vieta-${i+1}"><h3>6.${i+1}. ${title}</h3><p><code>${file}</code>. Komanda matuoja: ${scope}. Visų šio failo funkcijų rezultatai gaunami automatiškai.</p>${explainChange(file)}<h4>PRIEŠ (before)</h4>${box(command('nd2-before',file))}<h4>PO (after)</h4>${box(command('nd2-after',file))}${table([['Viso failo rodiklis','Prieš','Po'],['CC maksimumas',b.allFunctions.ccMax,a.allFunctions.ccMax],['CC suma',b.allFunctions.ccSum,a.allFunctions.ccSum],['Cognitive maksimumas',b.allFunctions.cognitiveMax,a.allFunctions.cognitiveMax],['Cognitive suma',b.allFunctions.cognitiveSum,a.allFunctions.cognitiveSum]])}<details><summary>Visų šio failo funkcijų skaičiai: ką turiu pamatyti?</summary><p>Eilutė nurodo funkcijos vietą atitinkamoje Git versijoje. Bevardžių funkcijų žymos, pvz., get ar map, išvedamos pagal jų iškvietimo vietą. ESLint tekste jos gali vadintis Arrow function arba Function. Cognitive0 gali neturėti atskiros įspėjimo eilutės.</p><h4>Prieš</h4>${functionTable(before,file)}<h4>Po</h4>${functionTable(after,file)}</details></section>`;
 }).join('')+'<p><b>Kaip pagrįsti, kad testuojamas elgesys išliko?</b> „Prieš refaktoringą užfiksavome dabartinį elgesį testais. Po pakeitimų tie patys 124 nauji ir 107 jau buvę testai praėjo. Taip patikrinome, kad testuojami scenarijai veikia kaip anksčiau.“ Išsaugoti rezultatai yra įrodymų failuose; kaip pačiam paleisti testus, žiūrėk 7 skyriuje. Sėkmingi testai patikrina pasirinktus scenarijus ir neįrodo visų įmanomų įvesčių.</p>';
 const focus=command('nd2-after','frontend/job-search.js')+' | Select-String -Pattern "loadJobs|fetchAllJobs" -Context 0,1';
 const glossary=terms.map(([name,lt,meaning])=>`<details class="term"><summary>${esc(name)} – ${esc(lt)}</summary><p>${esc(meaning)}</p></details>`).join('');
 const verification=String.raw`$env:NODE_PATH = Join-Path (Get-Location) 'node_modules'
Push-Location ..\JobSeeker-ND2-before
node ..\JobSeeker\node_modules\jest\bin\jest.js --config nd2/jest.config.cjs --runInBand
node nd2/measure.cjs --out nd2/runs/gynimas-tiesiogiai
Pop-Location
Push-Location ..\JobSeeker-ND2-after
node ..\JobSeeker\node_modules\jest\bin\jest.js --config nd2/jest.config.cjs --runInBand
node nd2/measure.cjs --out nd2/runs/gynimas-tiesiogiai
Pop-Location`;
 return `<section id="gyvai"><h2>6. Tiesioginės įrankių komandos visoms keturioms vietoms</h2><p><b>Čia paleidi patį ESLint su SonarJS.</b> git show paima pasirinktą seną arba naują failą, o ženklas <code>|</code> perduoda jo kodą analizės įrankiui. Komandos nekeičia tavo šakos ar programos failų.</p><p>Visos šios komandos taip pat išsaugotos <a href="komandos-gyvai.ps1">PowerShell faile komandos-gyvai.ps1</a>.</p><h3>6.0. Pirmiausia paruošk PowerShell</h3>${box(setup)}<p>Tikėtinos trys versijų eilutės: <b>v24.22.3</b>, <b>v9.39.1</b>, <b>3.0.5</b>. PATH eilutė galioja tik šiame terminalo lange. Kituose kompiuteriuose projekto kelias bus kitas. „Codex“ Node katalogas šiame pavyzdyje yra Manto kompiuterio.</p><p><b>Vienas komandų langelis reiškia vieną komandą</b>, išskyrus paruošimo bloką su keliomis eilutėmis. Naudok „Kopijuoti komandą“. Nepridėk <code>&#92;</code> eilutės gale.</p><div class="notice"><b>Ką reiškia warning?</b> Matavimo slenkstis 0 tyčia priverčia įrankį parodyti teigiamus CC ir Cognitive. Pvz., <code>has a complexity of 26</code> reiškia CC 26, o <code>Cognitive Complexity from 26</code> reiškia Cognitive 26. <b>2 ar 4 matavimo warnings nėra mūsų statinės analizės radinių skaičius.</b> Tiems radiniams naudojamas atskiras taisyklių profilis.</div><nav><a href="#vieta-1">CV tikrinimas</a> · <a href="#vieta-2">CV atsakymai</a> · <a href="#vieta-3">Skelbimų puslapis</a> · <a href="#vieta-4">Skelbimų filtrai</a></nav>${sections}<details><summary>Kaip iš ilgo frontend išrašo parodyti tik loadJobs ir fetchAllJobs?</summary><p>Pirmiau įsitikink, kad visas išrašas neturi analizės klaidos. Tada šis tekstinis filtras palieka atitinkamas CC eilutes ir po jų einančias Cognitive eilutes:</p>${box(focus)}<p>Prieš versijai pakeisk tik <code>nd2-after</code> į <code>nd2-before</code>. Laukiama: loadJobs prieš CC 13/Cognitive 15, po CC 8/Cognitive 9, nauja fetchAllJobs CC 6/Cognitive 6. Abiejų po funkcijų suma CC 14/Cognitive 15.</p></details><p><b>Ką sakyti gynime:</b> „Šia komanda iš Git paimu versiją prieš refaktoringą ir perduodu ją ESLint su SonarJS. Dabar tą patį darau versijai po pakeitimo. Rodau ir naujas pagalbines funkcijas, kad jų sudėtingumas nebūtų paslėptas.“</p></section>
 <section id="kiti-irankiai"><h2>7. Testai, padengimas, MI ir statinė analizė</h2><p>Jeigu reikia greitai pakartoti visą ND2 patikrą, iš pagrindinio JobSeeker aplanko paleisk:</p>${box('.\\ND2.cmd viskas')}<p>Tai paleidžia tikrą Jest, Istanbul padengimą, ESLint, SonarJS ir Plato MI variklį. Kiekvienai versijai turi praeiti124 nauji testai ir107 jau buvę testai. Pasirinktos srities padengimas100 %.</p><details><summary>Noriu tiesiogiai paleisti Jest ir MI / statinės analizės skriptą</summary><p>Abu atskiri before/after aplankai šiame kompiuteryje jau yra. Jei jų nėra, pagrindiniame aplanke pirmą kartą paleisk <code>.&#92;ND2.cmd viskas</code>, kuris juos saugiai parengs, arba naudok išsamaus vadovo worktree komandas.</p>${box(verification)}<p>Jest pats parodo testų ir padengimo lentelę. measure.cjs yra mūsų adapteris: CC ir Cognitive skaičiuoja ESLint/SonarJS, MI skaičiuoja tikras es6-plato variklis, o ne AI. Skriptas išsaugo pilną JSON kiekvienos versijos <code>nd2/runs/gynimas-tiesiogiai</code>. Žiūrėk <code>metrics.json</code> laukus <code>mi171</code>, <code>findings</code>, <code>functions</code>, <code>allFunctions</code>. MI skaičiuojamas visam failui.</p></details><p>Statiniams radiniams taikomos iš anksto parinktos ribos: CC &gt;15, Cognitive &gt;10, daugiau40 ne tuščių/ne komentarų funkcijos eilučių ir kitos <code>nd2/measure.cjs</code> taisyklės. Iš viso radinių13 prieš ir5 po. Neišspręsti atvejai ir aplinkos bibliotekų skirtumas aprašyti <a href="ND2_GYNIMO_VADOVAS.html">išsamiame vadove</a>.</p></section>
 <section id="terminai"><h2>8. Terminai paprastais žodžiais</h2><p>Paspausk terminą ir perskaityk paaiškinimą. Pradėk nuo CC, Cognitive, MI, testų, coverage, commit ir push.</p><input id="term-search" type="search" placeholder="Ieškok, pvz., cognitive, coverage, commit" aria-label="Ieškoti termino">${glossary}</section>
 <section id="github"><h2>9. Ką pateikti dėstytojui GitHub?</h2><p>Pateik būtent <b>ND2 šakos</b> nuorodą, nes atidarius įprastą saugyklos puslapį pirmiausia rodoma main.</p><ul><li><a href="https://github.com/MantasRupeika/JobSeeker/tree/nd2/individual-refactoring">ND2 šaka su visu kodu ir ataskaitomis</a>.</li><li><a href="https://github.com/MantasRupeika/JobSeeker/compare/c9d328a08c4bdb3d41038ea140d777074767a981...fcc0a2c172bfc0f5ade980bcbe9397ca9aa6aa0c">Programos pakeitimai prieš / po</a>.</li><li><a href="https://github.com/MantasRupeika/JobSeeker/commit/c9d328a08c4bdb3d41038ea140d777074767a981">Pradiniai testai prieš refaktoringą</a> ir <a href="https://github.com/MantasRupeika/JobSeeker/commit/fcc0a2c172bfc0f5ade980bcbe9397ca9aa6aa0c">galutinis programos refaktoringas</a>.</li></ul><p>GitHub HTML failą paprastai rodo kaip šaltinio kodą. Norėdamas skaityti šį vadovą kaip puslapį, atsisiųsk saugyklą ir atverk <code>nd2/PAPRASTAI.html</code>. GitHub naršyklėje patogu skaityti saugyklos README ir peržiūrėti failus bei commit skirtumus.</p><details><summary>Atkūrimas kitame kompiuteryje</summary><p>Reikia Node.js24.22.3, pnpm11.25.0 ir Git. Darbo pradžia:</p>${box('git clone --branch nd2/individual-refactoring https://github.com/MantasRupeika/JobSeeker.git JobSeeker-ND2\ncd JobSeeker-ND2\npnpm install --frozen-lockfile --ignore-scripts')}<p>Tada aštuonios git show ir ESLint komandos iš6 skyriaus veiks iš šio klonuoto aplanko. Manto Windows kelio į Node nereikia, jei tavo Node yra PATH. Worktree galima parengti <code>node nd2/paprastai.cjs viskas</code>. Native bcrypt reikia tik tikram serveriui, ne vienetų testams – žr. išsamų vadovą.</p></details></section>`;
}
function appendStudyGuide(html){
 const marker='<h1>ND2 paprastai: pirmiausia suprask vieną pavyzdį</h1>';
 const nav='<h1>ND2 paprastai: komandos ir terminai</h1><nav class="start"><b>Gynimui:</b> <a href="#gyvai">Node ir visos before/after komandos</a> · <a href="#kiti-irankiai">Testai, MI ir statinė analizė</a> · <a href="#terminai">Terminų žodynėlis</a> · <a href="#github">GitHub nuorodos dėstytojui</a></nav>';
 const css='<style>html{scroll-behavior:smooth}nav.start,.notice{background:#edf6f9;padding:18px;border-left:4px solid #19738b;margin:24px 0}.command{position:relative}pre{overflow-wrap:anywhere;font-size:16px;clear:both}.copy{float:right;padding:8px 14px;font-size:15px;cursor:pointer;background:#e4f4f8;border:1px solid #93b7c8;border-radius:4px}.wide{overflow-x:auto}details.term{margin:9px 0;padding:13px;font-size:18px}summary{cursor:pointer;font-weight:600}#term-search{box-sizing:border-box;width:100%;padding:12px;font:18px Arial;margin:15px 0}section{scroll-margin-top:20px}h3{margin-top:30px}h4{margin-bottom:8px}td{overflow-wrap:anywhere}@media print{.copy,#term-search{display:none}pre{font-size:11px}details[open]{break-inside:avoid}}</style>';
 const script=`<script>document.querySelectorAll('button.copy').forEach(button=>button.addEventListener('click',async()=>{const code=button.closest('.command').querySelector('code');try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(code.textContent)}else{const t=document.createElement('textarea');t.value=code.textContent;document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();if(!ok)throw new Error('copy')}button.textContent='Nukopijuota'}catch(e){const range=document.createRange();range.selectNodeContents(code);const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);button.textContent='Tekstas pažymėtas: Ctrl+C'}}));document.getElementById('term-search').addEventListener('input',event=>{const q=event.target.value.toLocaleLowerCase('lt');document.querySelectorAll('details.term').forEach(term=>{term.hidden=!term.textContent.toLocaleLowerCase('lt').includes(q)})});</script>`;
 return html.replace(marker,nav).replace('Jokio remote push neatlikta.','ND2 šakos nuorodą rasi GitHub skyriuje.').replace('</html>',css+extension()+script+'</html>');
}
module.exports={appendStudyGuide,command,setup,files};
