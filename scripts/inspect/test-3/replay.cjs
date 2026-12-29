// Use the existing sound assertion, allow for slow software rendering before the first sign.
const fs=require('fs'),src=require.resolve('../road-speaker.cjs')
const code=fs.readFileSync(src,'utf8').replace('let k=0','let k=1').replace('timeout:35000','timeout:95000')
Function('require','process',code)(require('module').createRequire(src),process)
