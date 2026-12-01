import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
for (const file of ['dist/app.mjs', 'dist/core.mjs', 'dist/storage.mjs', 'dist/progress.mjs', 'dist/exercise-guides.mjs', 'dist/updates.mjs', 'dist/build-info.mjs', 'dist/sw.js', 'scripts/serve.mjs']) execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
const program = JSON.parse(readFileSync('dist/program.json', 'utf8'));
const { DAYS, PHYSIO_ID } = await import('../dist/core.mjs');
for (const week of ['1', '2']) {
  const block = program.week_programs[week];
  if (Object.keys(block).join(',') !== DAYS.join(',')) throw new Error('Verkeerde trainingsvolgorde');
  for (const [day, specs] of Object.entries(block)) {
    const total = specs.filter(s => !s.optional).reduce((sum, s) => sum + (s.sets ?? 0), 0);
    if (total !== {upper_a:15,lower_a:16,upper_b:15,lower_b:17}[day]) throw new Error('Verkeerd aantal werksets voor ' + day);
    if (specs.length !== (day === 'upper_a' ? 9 : 8) || specs.at(-1).exercise_id !== PHYSIO_ID) throw new Error('Verkeerde oefenplaatsen voor ' + day);
    for (const spec of specs) for (const option of spec.choice_options || [spec]) if (!program.exercises[option.exercise_id]) throw new Error('Oefenbeschrijving ontbreekt');
  }
}
for (const file of ['index.html', 'app.mjs', 'core.mjs', 'progress.mjs', 'storage.mjs', 'styles.css', 'training.css', 'program.json', 'sw.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'exercise-guides.mjs', 'updates.mjs', 'build-info.mjs']) if (!existsSync('dist/' + file)) throw new Error('Ontbrekend appbestand: ' + file);
JSON.parse(readFileSync('dist/manifest.webmanifest', 'utf8'));
console.log('Buildcontrole geslaagd: alle modules, 8 trainingen, alle oefenbeschrijvingen en PWA-assets aanwezig.');
