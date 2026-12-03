'use strict';
const fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const vm=require('node:vm');
const repo=path.resolve(__dirname,'..');
const repositoryOnly=process.argv[2]==='--repository-only';
const upstream=repositoryOnly?repo:path.resolve(repo,process.argv[2]||'.');
const out=process.argv[3]?path.resolve(process.argv[3]):path.join(repo,'_site');
if(fs.existsSync(out))throw Error('_site already exists; use a fresh build directory.');
fs.mkdirSync(out);
if(repositoryOnly){
 const sheets=process.env.WIKI_SPRITE_ROOT || path.join(repo,'.wiki-sheets');
 fs.cpSync(sheets,path.join(out,'assets','pokemon'),{recursive:true});
 execFileSync('tar',['-xzf',path.join(repo,'assets','wiki-sprite-seed.tar.gz'),'-C',path.join(out,'assets','pokemon')]);
}else{
 for(const dir of ['js','assets'])fs.cpSync(path.join(upstream,dir),path.join(out,dir),{recursive:true});
}
// Unpack the default poses as individual PNGs at their public sprite paths.
const poses=path.join(repo,'assets','pose-packs');
for(const pack of fs.readdirSync(poses).filter(file=>/^part-\d+\.tar\.gz$/.test(file)).sort()){
 execFileSync('tar',['-xzf',path.join(poses,pack),'-C',out]);
}
const wiki=path.join(out,'helpful_tools');
const release=path.join(repo,'assets','wiki-release');
const packs=fs.readdirSync(release).filter(file=>/^part-\d{2}$/.test(file)).sort();
if(!packs.length)throw Error('Missing wiki release.');
const archive=Buffer.concat(packs.map(file=>fs.readFileSync(path.join(release,file))));
fs.mkdirSync(wiki);
execFileSync('tar',['-xzf','-','-C',wiki],{input:archive});
if(repositoryOnly){
 // These older renderers use the game's public asset host.
 const portraits=['wiki-data.js','events.js','finder-ui.js','game-reference/js/core/sprites.js'];
 for(const name of portraits){
  const file=path.join(out,'helpful_tools',name);
  const src=fs.readFileSync(file,'utf8');
  fs.writeFileSync(file,src.replace(/(?:\.\.\/)?assets\/pokemon\//g,'https://pokesurvivor.com/assets/pokemon/'));
 }
 // Use hosted sheets only when present and sized for the portrait layout.
 for(const [name,global] of [['november-portraits.js','NovemberPortraits'],['november-forms.js','NovemberForms']]){
  const file=path.join(wiki,name);
  const context={window:{}};
  vm.runInNewContext(fs.readFileSync(file,'utf8'),context);
  const data=context.window[global];
  for(const pair of Object.values(data.portraits || data)){
   for(const sheet of pair){
    if(!sheet)continue;
    const src=sheet.src.split('?')[0];
    if(!src.startsWith('assets/pokemon/'))continue;
    const sprite=path.join(out,src);
    const png=fs.existsSync(sprite)?fs.readFileSync(sprite):null;
    sheet.local=Boolean(png?.length>=24&&png.readUInt32BE(16)===sheet.w*sheet.n&&png.readUInt32BE(20)===sheet.h*sheet.r);
   }
  }
  fs.writeFileSync(file,`'use strict';\nwindow.${global}=${JSON.stringify(data)};\n`);
 }
 const runtime=path.join(wiki,'november-preview-runtime.js');
 const src=fs.readFileSync(runtime,'utf8');
 fs.writeFileSync(runtime,src.replace(/(window\.NovemberLocalSheets=)(\[[^\n]*\]);/,(_,start,list)=>{
  return start+JSON.stringify(JSON.parse(list).filter(file=>fs.existsSync(path.join(out,file))))+';';
 }));
 const worker=path.join(wiki,'sw.js');
 fs.writeFileSync(worker,fs.readFileSync(worker,'utf8').replace('pokesurvivor-wiki-v31','pokesurvivor-wiki-v32'));
}
require(path.join(wiki,'navigation.cjs')).apply(wiki);
require(path.join(wiki,'build-reference-data.cjs')).build(upstream,wiki);
for(const file of ['LICENSE','LICENSE-NONCOMMERCIAL.md','CREDITS.md'])fs.copyFileSync(path.join(upstream,file),path.join(out,file));
fs.writeFileSync(path.join(out,'.nojekyll'),'');
fs.writeFileSync(path.join(out,'index.html'),'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pok\u00e9Survivor Wiki</title><meta http-equiv="refresh" content="0;url=helpful_tools/"></head><body><a href="helpful_tools/">Open Pok\u00e9Survivor Wiki</a></body></html>');
const home=path.join(out,'helpful_tools/index.html');
fs.writeFileSync(home,fs.readFileSync(home,'utf8').replace('</main>','<p class="source">Unofficial fan wiki. Game code: <a href="https://github.com/JPTER78/pokesurvivor">Copyright 2026 JPTER78</a> · <a href="../LICENSE-NONCOMMERCIAL.md">Noncommercial licence</a> · <a href="../CREDITS.md">Asset credits</a></p></main>'));
let checked=0;
function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory()){if(entry.name!=='assets')walk(file);continue;}if(!file.endsWith('.html'))continue;const html=fs.readFileSync(file,'utf8'),base=html.match(/<base href="([^"]+)"/),baseDir=base?path.resolve(path.dirname(file),base[1]):path.dirname(file);for(const match of html.matchAll(/(?:src|href)="([^"#]+)"/g)){const link=match[1].split(/[?#]/)[0];if(!link||/^(?:https?:|data:|mailto:)/.test(link))continue;if(!fs.existsSync(path.resolve(baseDir,link)))throw Error('Missing '+link+' in '+file);checked++;}}}
walk(out);console.log('Built wiki; verified '+checked+' local HTML links.');
