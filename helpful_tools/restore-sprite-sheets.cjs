'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const {setTimeout: delay} = require('node:timers/promises');

const host = 'https://pokesurvivor.com/assets/pokemon/';
const animations = ['Walk', 'Attack', 'Charge', 'Faint', 'Hurt', 'Shoot'];
const output = path.resolve(process.argv[2] || '.wiki-sheets');
const signature = Buffer.from('89504e470d0a1a0a', 'hex');
const budget = process.argv[3] ? AbortSignal.timeout(Number(process.argv[3])) : null;

async function restore(relative) {
  const destination = path.join(output, relative);
  try {
    if ((await fs.stat(destination)).size > 24) return true;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const timeout = AbortSignal.timeout(8000);
      const signal = budget ? AbortSignal.any([budget, timeout]) : timeout;
      const response = await fetch(host + relative, {signal});
      if (response.status === 404 || response.status === 410) {
        await response.body?.cancel();
        return false;
      }
      if (!response.ok) {
        await response.body?.cancel();
        throw Error('HTTP ' + response.status);
      }
      const png = Buffer.from(await response.arrayBuffer());
      if (png.length < 24 || !png.subarray(0, 8).equals(signature)) throw Error('Expected a PNG sprite sheet');
      await fs.mkdir(path.dirname(destination), {recursive: true});
      await fs.writeFile(destination, png);
      return true;
    } catch (error) {
      if (budget?.aborted) return false;
      if (attempt === 3) throw Error(relative + ': ' + error.message, {cause: error});
      await delay(500 * 2 ** attempt);
    }
  }
}

async function download(files) {
  let cursor = 0;
  const available = [];
  const failures = [];
  async function worker() {
    while (cursor < files.length && !budget?.aborted) {
      const file = files[cursor++];
      try {
        if (await restore(file)) available.push(file);
      } catch (error) {
        failures.push(error.message);
      }
    }
  }
  await Promise.all(Array.from({length: 20}, worker));
  if (failures.length) console.warn(`${failures.length} sprite downloads failed. ${failures.slice(0, 6).join('; ')}`);
  console.log(`Restored ${available.length} of ${files.length} sprite sheets.`);
  return available;
}

async function main() {
  await fs.mkdir(output, {recursive: true});
  const source = await fs.readFile(path.join(__dirname, 'sprite-sheet-folders.txt'), 'utf8');
  const folders = source.trim().split(/\r?\n/);
  if (folders.some(folder => !/^\d+(?:\/k-[\w-]+)?(?:\/s)?$/.test(folder))) throw Error('Invalid sprite folder.');
  const priority = ['25/Idle.png', '25/s/Idle.png', '25/Walk.png', '25/Attack.png', '143/k-guardian-snorlax/Idle.png'];
  await download(priority);
  const idle = await download(folders.map(folder => folder + '/Idle.png'));
  await download(idle.flatMap(sheet => animations.map(animation => sheet.replace('Idle.png', animation + '.png'))));
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
