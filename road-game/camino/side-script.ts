import type {SidePath,Point,Prop,Zone} from './side.ts';
// Each section lists its own surfaces, physical props and ordered word actions in map units.
export function scenePath(id:number,name:string,start:string,world:string,script:string):SidePath{
 const sections:Zone[]=script.trim().split(/\n\s*\n/).map(block=>{
  const [layout,geometry,scenery,...lines]=block.split('\n');
  const [name,width,x,y]=layout.split('|');
  const shelves=geometry.split(' ').map(s=>s.split(':').map(Number));
  const props:Prop[]=scenery.split(' ').map(p=>{
   const [a,b,k,h]=p.split(':');return [+a,+b,k,h?+h:undefined]
  });
  const words:Zone['words']=lines.map(line=>{
   const [term,prompt,feedback,actions]=line.split('|');
   if(!actions)throw Error(line)
   const steps:Point[]=actions.split(' ').map(token=>{
    const [a,b,k,m,h]=token.split(':');return [+a,+b,k.replaceAll('_',' '),m||'use',h?+h:undefined]
   });
   return [term,prompt,feedback,steps]
  });
  return {name,width:+width,spawn:[+(x||2),+(y||0)],shelves,props,words}
 });
 return {id,name,start,world,sections}
}
