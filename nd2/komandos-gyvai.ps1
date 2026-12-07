# Tiesiogines ESLint / SonarJS komandos Manto kompiuteriui.
# Galima kopijuoti atskira komanda arba vykdyti visa faila is JobSeeker aplanko.
# Programa ir Git saka nekeiciamos.
cd "C:\Users\manta\Documents\ChatGPT\Studijos\JobSeeker"
$env:Path = 'C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1130-87-0_26.1130.87.0_x64__3k8sg7r9htsxt\dependencies\node\bin;' + $env:Path
node --version
node node_modules/eslint/bin/eslint.js --version
node -p "require('eslint-plugin-sonarjs/package.json').version"

# PRIES: CV laukų tikrinimas
Write-Output 'PRIES: backend/validation/cv.js'
git show nd2-before:backend/validation/cv.js | node node_modules/eslint/bin/eslint.js --stdin --stdin-filename backend/validation/cv.js --no-config-lookup --plugin sonarjs --rule 'complexity: ["warn", 0]' --rule 'sonarjs/cognitive-complexity: ["warn", 0]'
if ($LASTEXITCODE -ne 0) { throw 'ESLint analizes klaida: backend/validation/cv.js PRIES' }

# PO: CV laukų tikrinimas
Write-Output 'PO: backend/validation/cv.js'
git show nd2-after:backend/validation/cv.js | node node_modules/eslint/bin/eslint.js --stdin --stdin-filename backend/validation/cv.js --no-config-lookup --plugin sonarjs --rule 'complexity: ["warn", 0]' --rule 'sonarjs/cognitive-complexity: ["warn", 0]'
if ($LASTEXITCODE -ne 0) { throw 'ESLint analizes klaida: backend/validation/cv.js PO' }

# PRIES: CV atsakymų formavimas
Write-Output 'PRIES: backend/routes/cv.js'
git show nd2-before:backend/routes/cv.js | node node_modules/eslint/bin/eslint.js --stdin --stdin-filename backend/routes/cv.js --no-config-lookup --plugin sonarjs --rule 'complexity: ["warn", 0]' --rule 'sonarjs/cognitive-complexity: ["warn", 0]'
if ($LASTEXITCODE -ne 0) { throw 'ESLint analizes klaida: backend/routes/cv.js PRIES' }

# PO: CV atsakymų formavimas
Write-Output 'PO: backend/routes/cv.js'
git show nd2-after:backend/routes/cv.js | node node_modules/eslint/bin/eslint.js --stdin --stdin-filename backend/routes/cv.js --no-config-lookup --plugin sonarjs --rule 'complexity: ["warn", 0]' --rule 'sonarjs/cognitive-complexity: ["warn", 0]'
if ($LASTEXITCODE -ne 0) { throw 'ESLint analizes klaida: backend/routes/cv.js PO' }

# PRIES: Darbo skelbimų puslapis
Write-Output 'PRIES: frontend/job-search.js'
git show nd2-before:frontend/job-search.js | node node_modules/eslint/bin/eslint.js --stdin --stdin-filename frontend/job-search.js --no-config-lookup --plugin sonarjs --rule 'complexity: ["warn", 0]' --rule 'sonarjs/cognitive-complexity: ["warn", 0]'
if ($LASTEXITCODE -ne 0) { throw 'ESLint analizes klaida: frontend/job-search.js PRIES' }

# PO: Darbo skelbimų puslapis
Write-Output 'PO: frontend/job-search.js'
git show nd2-after:frontend/job-search.js | node node_modules/eslint/bin/eslint.js --stdin --stdin-filename frontend/job-search.js --no-config-lookup --plugin sonarjs --rule 'complexity: ["warn", 0]' --rule 'sonarjs/cognitive-complexity: ["warn", 0]'
if ($LASTEXITCODE -ne 0) { throw 'ESLint analizes klaida: frontend/job-search.js PO' }

# PRIES: Darbo skelbimų filtrai
Write-Output 'PRIES: backend/routes/jobs.js'
git show nd2-before:backend/routes/jobs.js | node node_modules/eslint/bin/eslint.js --stdin --stdin-filename backend/routes/jobs.js --no-config-lookup --plugin sonarjs --rule 'complexity: ["warn", 0]' --rule 'sonarjs/cognitive-complexity: ["warn", 0]'
if ($LASTEXITCODE -ne 0) { throw 'ESLint analizes klaida: backend/routes/jobs.js PRIES' }

# PO: Darbo skelbimų filtrai
Write-Output 'PO: backend/routes/jobs.js'
git show nd2-after:backend/routes/jobs.js | node node_modules/eslint/bin/eslint.js --stdin --stdin-filename backend/routes/jobs.js --no-config-lookup --plugin sonarjs --rule 'complexity: ["warn", 0]' --rule 'sonarjs/cognitive-complexity: ["warn", 0]'
if ($LASTEXITCODE -ne 0) { throw 'ESLint analizes klaida: backend/routes/jobs.js PO' }
