import { readdir, readFile } from 'node:fs/promises';
for (const dir of ['src', 'test'])
  for (const f of await readdir(dir, { recursive: true })) {
    if (!/\.js$/.test(f)) continue;
    const text = await readFile(dir + '/' + f, 'utf8');
    if (/TODO PR1[34]|test\.todo\(|test\.skip\(/.test(text)) throw Error('Unfinished: ' + f);
  }
