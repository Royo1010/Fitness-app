import { readFile, writeFile } from 'node:fs/promises';

const source = new URL('../sources/fitnessprogramma_v2_3.json', import.meta.url);
const output = new URL('../dist/program.json', import.meta.url);
const contents = await readFile(source, 'utf8');
if (process.argv.includes('--check')) {
  if (contents !== await readFile(output, 'utf8')) {
    throw new Error('Programmabron en distributie verschillen. Voer npm run sync:program uit.');
  }
} else {
  await writeFile(output, contents);
}
