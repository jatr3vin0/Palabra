// Adapt existing stand-alone tests in memory to this WebKit build. No files changed upstream.
const fs=require('fs')
const key=process.argv[2],src=require.resolve('../'+key+'.cjs')
let code=fs.readFileSync(src,'utf8')
if(key==='exam-look'){
 process.env.OUT=__dirname+'/.work/exam'
 fs.mkdirSync(process.env.OUT,{recursive:true})
 code=code.replace('const { chromium }','const { webkit: chromium }').replace('["t", 1024, 700]','["a", 667, 300]').replace('deviceScaleFactor: 2','deviceScaleFactor: 1')
}else{
 code=code.replace(/await (\w+)\(chromium(?:,\s*(?:true|false|o|wide))?\)\s*;?/g,'').replaceAll('[chromium,webkit]','[webkit]').replaceAll("['chromium','webkit']","['webkit']")
}
if(key==='app-station'&&process.env.CITY){
 // loop.nextStep highlights a city game before the three final wins.
 code=code.replace('i>0&&i<40&&mode<3','i>0&&mode<3')
}
process.argv.splice(2,1)
Function('require','__dirname','process',code)(require('module').createRequire(src),require('path').dirname(src),process)
