import {cp,mkdir,readdir,stat} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for (const name of await readdir('public')) await cp('public/'+name,'dist/'+name,{recursive:true});
console.log('Static production bundle ready in dist.');
