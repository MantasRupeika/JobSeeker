# ND2 matavimo sutartis (užfiksuota prieš refaktoringą)

Pasirinktos vietos: `frontend/job-search.js::loadJobs`, visas `backend/routes/jobs.js`, `backend/validation/cv.js` ir `backend/routes/cv.js`. ND1 pagrindimas: skaidrės 6, 8, 12, 18 ir 27. Visus keturis pakeitimus Mantas pristato individualiai.

## Pradinė būklė

Vartotojo darbalaukio kopija: `C:/Users/manta/Desktop/JobSeeker/JobSeeker`, `develop`, HEAD `595514c643c05a474a13f5c04ce3ba447c140ca4`. Tracked failai nepakeisti. Vienas untracked failas `Praktine_PS_proceso_diagrama.md`, paliktas originalioje vietoje. ND2 kopija parengta atskirai Studijos/JobSeeker, šaka `nd2/individual-refactoring`. GitHub main atsisiuntimo metu: `f99efb90e3fb55792d718a47b3bc62986976be64`. Abiejų tree: `5f3913763840bf468cfcbc3a70f7a02cd8e2eba6`. Jokio push.

## Įrankiai ir apimtis

Node 24.22.3, pnpm 11.25.0, pilnos versijos ir tranzityvios priklausomybės `pnpm-lock.yaml`. `pnpm install --frozen-lockfile --ignore-scripts`. Testavimui bcrypt native build nereikia, esami auth testai jį mockina. Įrankiai įdiegti šakniniame pakete, backend manifestas ir jo lock nepakeisti. Tai ND2 analizės aplinka, ne produkcijos priklausomybių atnaujinimas. Senesni įrankiai parinkti sąmoningai palyginamumui ir stabiliai metodikai. SonarJS priklausomybė TypeScript fiksuota 5.9.3, nes nefiksuotas >=5 intervalas atsisiuntė nesuderinamą 7 versiją.

1. ESLint 9.39.1 `complexity`, variant `classic`. SonarJS 3.0.5 `cognitive-complexity`. Matavimo režimas su slenksčiu 0 grąžina funkcijų skaitines reikšmes. Tai **nėra kokybės radinių skaičius**. Cognitive nepraneštos funkcijos turi 0. Išsaugomos visos funkcijos, maksimalios ir suminės reikšmės. CC kiekvienai funkcijai turi bent bazinį 1, todėl išskyrus helperį suma gali padidėti vien dėl papildomos funkcijos.
2. MI: es6-plato 1.2.3 variklis typhonjs-escomplex 0.0.12, `analyzeModuleAST`, numatytas `newmi:false`, AST iš @babel/parser 7.29.0. Šis kelias naudoja tikrą Plato variklį, nepriklausomai paleisto ESLint 6.2.2 iš seno Plato paketo nereikia. Gaunamas MI 0–171, papildomai tiesiškai perskaičiuotas /100. Netaikomas Microsoft/Radon kitas MI. Prieš rezultatai jobs 75.220, validation/cv 75.591, routes/cv 85.124 sutampa su ND1 apvalinimu. MI skaičiuojamas visam kiekvienam failui, o ne vien loadJobs. Išsaugomi visi žali variklio duomenys su jo nustatymais, Halstead, LLOC ir funkcijų CC. Plato CC nėra ESLint CC: pvz. jobs 28 ir 29, jų tarpusavyje nelyginame.
3. Statinė analizė: tie patys 4 failai ir tos pačios taisyklės prieš/po: CC >15, Cognitive >10, funkcija >40 ne tuščių/ne komentarų fizinių eilučių (IIFE praleidžiama), SonarJS identiškos funkcijos ir sujungiami įdėtiniai if, ESLint unreachable/dupe-args/constant-condition. Tikslus JSON `measure.cjs`. Tai tik šių taisyklių radiniai, ne visas SonarQube/Semgrep auditas ir ne viso projekto saugumo įvertinimas. Kiekvienas pranešimas saugomas su taisykle, eilute ir tekstu.
4. Jest 29.7.0 + Istanbul: statements, branches, functions ir lines. Backend matuojami visi 3 pasirinkti failai. Frontend vienetų testams AST iškerpa tikras `loadJobs` ir jo naujų helperių deklaracijas, palikdamas eilučių pozicijas ir instrumentuodamas Istanbul. Tai **pasirinktos srities**, ne viso frontend failo ar projekto padengimas. Visos būsimos loadJobs pagalbinės funkcijos įtraukiamos į tą pačią sritį. DOM/API priklausomybės keičiamos testų dubliais. Produkcijos kode test seam nededamas. Testų duomenų bazė neatidaroma: maršrutų DB modulis mockintas iki importo. Esami 107 testai paleidžiami atskirai kaip regresijos patikra.

## Elgesio sutartis

Testai saugo klaidų tekstus ir jų eilę, SQL filtrų/parametrų seką, puslapiavimo ribas, JavaScript Number/parseInt konversijas, tuščias/null reikšmes, CV JSON parse/serialization ir `updated_at` buvimą tik GET atsakyme. loadJobs saugo nuoseklų puslapių gavimą, netinkamų vietovių filtravimą, klaidas ir pasenusių užklausų rezultatų ignoravimą. Užklausų nenutraukiame, nekeičiamas lenktyniavimo scenarijus su netinkamais filtrais. Tai galimi ateities funkcionalumo darbai.

Vienetų testai sumažina regresijos riziką, bet neįrodo matematinio visos programos ekvivalentiškumo. 100 % šakų neapima visų įvesties kombinacijų. HTTP/DB ryšys, naršyklė ir autentifikacija tikrinami papildomai arba esamais testais. ND1 dokumento teiginiai laikomi ankstesnio darbo duomenimis, o nauji skaičiai gaunami įrankiais.

## Paleidimas

Iš projekto šaknies: `node nd2/verify.cjs before` (ar kitas aiškus etiketės vardas). Skriptas išsaugo pilnus testų išrašus, Jest JSON, HTML/LCOV/JSON padengimą, metrikų JSON/Markdown, žalius MI duomenis ir komandas `nd2/runs/<etiketė>`. Klaidos stabdo vykdymą. Oficialūs before/after rezultatai kopijuojami į versijuojamą `nd2/evidence`, o pakartotiniams bandymams naudojamas ignoruojamas `runs`.

Fiksuotų versijų metodo šaltiniai: https://eslint.org/docs/latest/rules/complexity, https://github.com/SonarSource/SonarJS, https://github.com/the-simian/es6-plato ir įdiegtas šių paketų kodas. CC = 1 + sprendimų taškai yra mokomasis orientyras: konkrečius &&, ||, ?:, catch ir numatytųjų parametrų atvejus apibrėžia pasirinktas įrankis.

## Galutinio paaiškinimo patikslinimas

„MI /171“ reiškia pirminį variklio indeksą su viršutine riba 171. Su `newmi:false` jis teoriškai gali būti neigiamas (variklis neapriboja ties nuliu). Visos šio palyginimo reikšmės teigiamos, todėl patikslinimas skaičių nekeičia. 0–100 perskaičiavimas šiuose rezultatuose yra tiesinis.

Galutinė programos versija: `fcc0a2c172bfc0f5ade980bcbe9397ca9aa6aa0c` (`nd2-after`). 124 nauji ir 107 esami testai praėjo abiem versijoms ir po kiekvieno pakeitimo. `evidence/replay` bei `evidence/steps` išsaugo pakartotinius matavimus iš konkrečių commit worktree. Vėlesni dokumentų commit nekeičia palyginamos programos versijos.

`demo.cjs` naudoja atskirą paleidimo aplinkos DB injekciją per Node require cache, todėl produkcijos database.js nereikėjo testavimo pakeitimų. Tikri serveriai naudoja atskiras sintetines DB, tikrą auth ir migracijas. Smoke patikroje CV CRUD vykdomas per HTTP, darbo paieška ir išsaugojimas tikrinami tikroje naršyklėje. CARTO fonas abiem versijoms rodė API rakto reikalavimą, Leaflet ir žymekliai užsikrovė. Tai dokumentuota, bet šiame refaktoringe netaisyta.

## Programos bibliotekų aplinkos ribos

ND2 šakninis paketas fiksuoja ir testų/demonstracijos bibliotekas: Express 5.0.1, dotenv 16.4.5, jsonwebtoken 9.0.2, bcrypt 5.1.1 ir Supertest 7.0.0. Jos tenkina backend/package.json deklaruotus intervalus. Originalus backend/package-lock.json, kuris nepakeistas, fiksuoja atitinkamai Express 5.2.1, dotenv 16.6.1, jsonwebtoken 9.0.3, bcrypt 5.1.1 ir Supertest 7.2.2. Taigi šio darbo testai ir demonstracija vykdyti apibrėžtoje ND2 aplinkoje, vienodoje prieš ir po, o ne atskirai atlikus backend npm ci pagal jo originalų lock. Šis skirtumas nekeičia statinių CC/Cognitive/MI matavimų metodo, tačiau riboja teiginį apie visas galimas diegimo aplinkas. Produkcijos manifestai ir lock failas neatnaujinti.
