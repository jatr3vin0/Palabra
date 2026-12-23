import {readdirSync,readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const kit={crossStoryComplete:true,help:{lives:7,hints:8,shield:5,revive:3,enemySlow:.7,coinBonus:2}};
for(const path of readdirSync('tests').filter(p=>p.endsWith('.mjs')&&!['armor.mjs','catalog.mjs','equipped.mjs'].includes(p))){
 const child=spawnSync(process.execPath,["tests/"+path],{env:{...process.env,TEST_ARMOR:process.argv.includes("--plain")?"":"full"},encoding:"utf8"});
 if(child.status)throw Error(path+' '+child.stderr.slice(0,900));
 console.log(path,'passed')
}
