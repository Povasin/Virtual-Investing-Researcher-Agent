import {copyFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {staticRoutePaths} from '../src/model.ts';

const dist=fileURLToPath(new URL('../dist/',import.meta.url));
const entry=resolve(dist,'index.html');
for(const path of staticRoutePaths){
  const directory=resolve(dist,path.slice(1));
  await mkdir(directory,{recursive:true});
  await copyFile(entry,resolve(directory,'index.html'));
}
