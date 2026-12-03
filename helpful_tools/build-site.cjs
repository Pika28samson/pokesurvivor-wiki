'use strict';
const fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const repo=path.resolve(__dirname,'..');
const repositoryOnly=process.argv[2]==='--repository-only';
const upstream=repositoryOnly?repo:path.resolve(repo,process.argv[2]||'.');
const out=process.argv[3]?path.resolve(process.argv[3]):path.join(repo,'_site');
if(fs.existsSync(out))throw Error('_site already exists; use a fresh build directory.');
fs.mkdirSync(out);
if(repositoryOnly){
 const sprite='assets/pokemon/25/Walk.png';
 fs.mkdirSync(path.dirname(path.join(out,sprite)),{recursive:true});
 fs.copyFileSync(path.join(repo,sprite),path.join(out,sprite));
}else{
 for(const dir of ['js','assets'])fs.cpSync(path.join(upstream,dir),path.join(out,dir),{recursive:true});
}
// Unpack the default poses as individual PNGs at their public sprite paths.
const poses=path.join(repo,'assets','pose-packs');
for(const pack of fs.readdirSync(poses).filter(file=>/^part-\d+\.tar\.gz$/.test(file)).sort()){
 execFileSync('tar',['-xzf',path.join(poses,pack),'-C',out]);
}
fs.cpSync(__dirname,path.join(out,'helpful_tools'),{recursive:true,filter:s=>!['hosting','swarm_simulator'].includes(path.basename(s))});
if(repositoryOnly){
 // Full sprite sheets come from the game's public asset host.
 // The wiki publishes the standalone default poses unpacked above.
 const portraits=['wiki-data.js','events.js','finder-ui.js','game-reference/js/core/sprites.js'];
 for(const name of portraits){
  const file=path.join(out,'helpful_tools',name);
  const src=fs.readFileSync(file,'utf8');
  fs.writeFileSync(file,src.replace(/(?:\.\.\/)?assets\/pokemon\//g,'https://pokesurvivor.com/assets/pokemon/'));
 }
}
require('./navigation.cjs').apply(path.join(out,'helpful_tools'));
require('./build-reference-data.cjs').build(upstream,path.join(out,'helpful_tools'));
fs.mkdirSync(path.join(out,'helpful_tools/swarm_simulator/results'),{recursive:true});
for(const file of ['move-dps.csv','move-dps.json'])fs.copyFileSync(path.join(__dirname,'swarm_simulator/results',file),path.join(out,'helpful_tools/swarm_simulator/results',file));
for(const file of ['LICENSE','LICENSE-NONCOMMERCIAL.md','CREDITS.md'])fs.copyFileSync(path.join(upstream,file),path.join(out,file));
fs.writeFileSync(path.join(out,'.nojekyll'),'');
fs.writeFileSync(path.join(out,'index.html'),'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pok\u00e9Survivor Wiki</title><meta http-equiv="refresh" content="0;url=helpful_tools/"></head><body><a href="helpful_tools/">Open Pok\u00e9Survivor Wiki</a></body></html>');
const home=path.join(out,'helpful_tools/index.html');
fs.writeFileSync(home,fs.readFileSync(home,'utf8').replace('</main>','<p class="source">Unofficial fan wiki. Game code: <a href="https://github.com/JPTER78/pokesurvivor">Copyright 2026 JPTER78</a> · <a href="../LICENSE-NONCOMMERCIAL.md">Noncommercial licence</a> · <a href="../CREDITS.md">Asset credits</a></p></main>'));
let checked=0;
function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory()){if(entry.name!=='assets')walk(file);continue;}if(!file.endsWith('.html'))continue;const html=fs.readFileSync(file,'utf8'),base=html.match(/<base href="([^"]+)"/),baseDir=base?path.resolve(path.dirname(file),base[1]):path.dirname(file);for(const match of html.matchAll(/(?:src|href)="([^"#]+)"/g)){const link=match[1].split(/[?#]/)[0];if(!link||/^(?:https?:|data:|mailto:)/.test(link))continue;if(!fs.existsSync(path.resolve(baseDir,link)))throw Error('Missing '+link+' in '+file);checked++;}}}
walk(out);console.log('Built wiki; verified '+checked+' local HTML links.');
