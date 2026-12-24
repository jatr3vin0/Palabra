// Record reusable clips once. The app combines a word and at most one cue.
export function actionClip(task:any){
 const first=task[3][0],m=first.move??first[3]
 if(['walk','door','land','dash','catch','dip','touch','wide'].includes(m))return 'Avanza'
 if(['bump','jump','bounce','echo'].includes(m))return 'Salta'
 if(['wait','traffic','clock'].includes(m))return 'Espera'
 if(['pull','heal','charge'].includes(m))return 'Mantén pulsado'
 return 'Usa Acción'
}
export function voiceKey(v:string){
 return v.normalize('NFC').toLowerCase().replace(/[¡!¿?.,:;…]/g,'').trim().replace(/\s+/g,' ')
}
export const alerts=['¡Corre!','¡Explota!','¡Cuidado!','¡Ahora!','¡Salta!','¡Furia!','¡Dardo!','¡Viento!','¡Agáchate!','¡Vienen!','¡Orden!','¡Arriba!','¡Cae!','¡Alto!','¡Ataca!','¡Rugido!','¡Avalancha!','¡Se mueve!','¡Se levanta!','¡Viene el agua!','¡Despierta!','¡Ya llueve!','¡Pisa!','¡Sube rápido!','¡Escucha!','¡Agarra!','¡Ruido!','¡Guardianes!','¡Fuera!','¡Cerramos!','¡Ya!','Se hunde','Se marchita','La isla se hunde','Espinas','Anochece','Cambia','Enciende','Apaga','Rescata','Gira','Sube','Acción','Baja','Excelente','Uno','Dos','Tres','Cuatro','Mano izquierda','Mano derecha','Libros','Balanza','Suelo']
export function voiceBank(courses:any[]){
 const bank=new Map<string,string>()
 for(const c of courses)for(const task of c.words??c.sections.flatMap((z:any)=>z.words)){
  bank.set(voiceKey(task[0]),task[0])
  const action=actionClip(task)
  if(!bank.has(voiceKey(action)))bank.set(voiceKey(action),action)
 }
 for(const v of alerts)if(!bank.has(voiceKey(v)))bank.set(voiceKey(v),v)
 return bank
}
export function clipFor(bank:Map<string,string>,line:string){
 const clue=/^(?:Golpea el (\S+) de un salto|Atrapa la carta de (\S+))/.exec(line)
 if(clue)return bank.get(voiceKey(clue[1]||clue[2]))||''
 const raw=line.split(/[·.!?]/)[0],key=voiceKey(raw)
 if(bank.has(key))return bank.get(key)!
 const hazard=alerts.find(a=>key.startsWith(voiceKey(a)+' '))
 if(hazard)return bank.get(voiceKey(hazard))!
 const verb=/\b(salta|sube|baja|espera|avanza|gira|acción|agáchate|corre|explota|rescata|cambia|enciende|apaga)\b/i.exec(key)
 return verb?bank.get(voiceKey(verb[0]))||'':''
}
