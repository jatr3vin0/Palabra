import {readFileSync,writeFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const files=['armor','encounters','heart-prizes','portal','pictures','speech','field','recognition','touch','costume','depth-script','side-script','route','art','pickups','effects','paths/00','paths/01','paths/02','paths/03','paths/04','paths/05','paths/06','paths/07','paths/08','paths/09','paths/10','paths/11','paths/12','paths/13','paths/14','paths/15','paths/16','paths/17','paths/18','paths/19','paths/20','paths/21','paths/22','paths/23','paths/24','paths/25','paths/26','paths/27','paths/28','paths/29','paths/30','paths/31','paths/32','paths/33','paths/34','paths/35','paths/36','paths/37','paths/38','paths/39','side','side-view','horizon','vista','atlas','trails','passage','pilgrimage','sinai-ascent','hedge','scene','house-act','dust-act','twins-act','forge-act','bath-act','axle','parapet','grace','slumber','spiral','timber','maul-act','chain-act','clinic','seals','night','cavern-act','supper','parade','verdict','windows','silver','brine','glow','rush','promise-act','flock','hour','mirrors','flatter','dream','elastic','bloom','locks','relay','village','stages','engagement','feedback','app'];
const bundle=parts=>parts.map(f=>stripTypeScriptTypes(read(f+'.ts')).replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n');
const body=bundle(files);
const graphics='/*\n'+read('graphics/THREE-LICENSE.txt')+'\n*/\n'+read('graphics/render.js')+'\n'
const visual=graphics+read('../pilgrim.js')
.replace('const sprite=sheets[view+', "const doing=view==='side'&&f>=16;const sprite=doing?sheets.actionsBoy?.[f-16]:sheets[view+")
.replace('const lift=back?', 'const lift=doing?(tier<4?8:5.2):back?')
.replace('const backY=',`sideHeads.length=16;sideHeads.push([171,86,.89,.4],[141,69,.92,.16],[129,52,.9],[152,56,.9],[120,51,.87],[146,56,.89,.16],[151,58,.87,.18],[96,56,.88],[114,48,.88,-.18],[114,48,.88,-.18],[127,54,.87],[130,50,.9],[116,49,.85,-.12],[107,57,.9,-.23],[110,91,.9],[128,89,.9,.12]);
const backY=`).replace("const back=view==='rear'","const back=view!=='side'").replace("const f=pose??","const f=view==='front'?[0,1,3,4,5,6][Math.floor(time*10)%6]:pose??").replace('128,backY[f]',"128,view==='front'?51:backY[f]").replace('dir,pose){','dir,pose,ctx,time,tier,velocity){').replace('const velocity=bonus?-fall:hero.vy;','');
const sheets=Object.fromEntries(Object.entries({actionsBoy:3550,frontBoy:3551,frontHat:3559,sideBoy:3536,rearBoy:3535,sideHat:3557,rearHat:3558}).map(([key,n])=>[key,readFileSync(new URL('../helmet-assets/'+n+'.webp',import.meta.url)).toString('base64')]));
writeFileSync(new URL('Camino.html',import.meta.url),read('shell.html').replace('WORD_GLOSS',()=>JSON.stringify(Object.fromEntries(JSON.parse(read('../data/words-1000.json')).map(w=>[w.es,w.en])))).replace('JOURNEY_DATA',()=>read('journeys/controls.json')).replace('/*SOURCE*/',()=>visual+'\n'+body).replace('EMBEDDED_ART',()=>JSON.stringify(sheets)));
const armorJS=stripTypeScriptTypes(read('armor.ts'));
writeFileSync(new URL('armor.mjs',import.meta.url),armorJS);
import {entries as catalog} from './courses.ts'
import {voiceBank} from './speech.ts'
const lines=new Set(voiceBank(catalog).values())
const strings=JSON.stringify([...lines].filter(Boolean).sort(),null,2)+'\n';
if(process.argv.includes('--check-strings')){
 if(strings!==read('STRINGS.json'))throw Error('STRINGS.json out of date')
}else writeFileSync(new URL('STRINGS.json',import.meta.url),strings);
const hostBody=bundle([...files.filter(f=>!['atlas','app'].includes(f)),'courses','coach-lines','coach','director','host']);
// The app draws the hero (cfg.hero.paint) and everything else (cfg.art) itself: its file needs neither the 3D library nor the old hero sheets.
writeFileSync(new URL('road.mjs',import.meta.url),'const HOST_GLOSS='+JSON.stringify(Object.fromEntries(JSON.parse(read('../data/words-1000.json')).map(w=>[w.es,w.en])))+';\n'+hostBody+'\nfunction costume(){} function loadPilgrim(){return Promise.resolve()}\n'+'\nexport {createRoadGame,pathWords};\nexport const STRINGS='+strings+';\n');
import {existsSync} from 'node:fs';
if(catalog.every(c=>existsSync('replays/'+c.id+'.gz'))){
 const traces=catalog.map(c=>readFileSync('replays/'+c.id+'.gz').toString('base64'));
 const data=read('../REDESIGN-WORD-CHOICES.csv').split('\n').map(q=>q.split('"'));
 const ranks=catalog.map(c=>data.filter(q=>q[1]===String(c.id)).map(q=>+q[7]));
 const html=read('Camino.html').replace('<div id=panel>',()=>'<script>window.recordings='+JSON.stringify(traces)+';window.rankTable='+JSON.stringify(ranks)+'</script><button id=manual hidden style="position:absolute;bottom:16px;left:16px;z-index:2">Tomar el control</button><div id=panel>').replace('<details id=levels>',read('review.html')+'<details id=levels>');
 writeFileSync('demo.html',html)
}
