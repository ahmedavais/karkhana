import { resolve } from 'node:path';
import { addPageFiles } from './page-files.js';

const [from, to] = process.argv.slice(2).map((folder) => resolve(folder));

for (const file of addPageFiles(from, to)) console.log(file);
