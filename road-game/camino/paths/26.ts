import {depthPath} from '../depth-script.ts'
export const mine=depthPath(26,'La Mina de Plata de Demas','La Casa de Mnasón','Las Tentaciones del Camino',['El freno','El filón de plata','La pasarela','El desvío de los relojes','El montacargas'],`
aire|Busca aire fresco. Salta en la corriente y aterriza en la vía alta.|El humo no es aire limpio.|9:1.6:gust:jump:wind 9:-1.6:fire:miss 19:0:rail
compartir|Para compartir el pan frena en el puesto y reparte dos raciones.|Busca la panadería.|8:-1.6:bread:press:bread 8:1.6:pot:miss 15:0:child:deliver 23:1.6:guard:deliver
el desayuno|El desayuno te da fuerzas. Come un huevo y rompe las dos cajas.|El cascarón vacío no alimenta.|8:1.6:egg:press:strong 8:-1.6:shell:miss 14:0:crate:smash 20:-1.6:stack:smash
la cuenta|Paga la cuenta del viaje. Recoge cinco monedas con el imán y frena junto a la caja.|La cuenta es de cinco.|8:-1.6:magnet:press:magnet 15:0:coin:touch:five 23:1.6:#5:press 23:-1.6:#2:miss
hermoso|El hermoso cristal azul te protege. Cruza las espinas del túnel.|Toma el cristal azul.|9:1.6:crystal:press:aura 9:-1.6:rock:miss 18:0:thorn:shield
tranquilo|Mantén el carro tranquilo en el desvío. Frena y espera al ocaso.|Usa el banco apartado.|8:-1.6:chair:press:rest 8:1.6:engine:miss 22:0:sunset
tonto|No seas tonto. Escapa del carro suelto y salta el cargamento.|Salta al ver las cajas.|8:1.6:wagon:touch:pursuit 16:0:crate:jump 24:-1.6:flag:touch:free
la bondad|Demuestra la bondad compartiendo pan con dos mineros.|Elige la hogaza redonda.|8:-1.6:bread:press:bread 8:1.6:rock:miss 15:0:helm:deliver 22:1.6:neighbor:deliver
débil|El soporte débil se dobla. Hazte pequeño y pasa por debajo.|La manzana te haría grande.|8:1.6:seed:press:tiny 8:-1.6:apple:miss 16:0:branch:small 23:-1.6:arch
calor|Lleva calor a la vía helada. Cruza la puerta del sol y derrite el hielo.|La luna enfría la vía.|8:-1.6:sunGate:door:torch 8:1.6:moonGate:miss 17:0:ice:press:thaw
la sopa|Baja del carro para tomar la sopa. Rompe el cajón bajo el puente.|El aceite no se come.|8:1.6:soup:press:strong 8:-1.6:oil:miss 18:0:crate:smash
la ropa|Elige la ropa de trabajo y pasa entre las chispas de la fragua.|El vestido es de fiesta.|8:-1.6:shirt:press:aura 8:1.6:dress:miss 18:0:fire:shield
feliz|Haz feliz al niño llevando su regalo a la clínica del puente alto.|Busca el paquete con lazo.|8:1.6:gift:press:gift 8:-1.6:bag:miss 16:0:boards:jump 23:-1.6:hospital:deliver
gastar|Vas a gastar dos monedas. Sube al carro barato y salta dos topes.|Cinco monedas es demasiado.|8:-1.6:#2:press:cart 8:1.6:#5:miss 15:0:rail:jump 23:1.6:rail:jump
la oferta|Aprovecha la oferta del minero. Usa el imán para recoger cinco monedas de plata.|La pala no atrae monedas.|8:1.6:magnet:press:magnet 8:-1.6:stick:miss 19:0:coin:touch:five
el futuro|Decide el futuro del viaje. Ve a la derecha para competir o al centro para pasear. Cruza en verde.|Espera en el semáforo.|9:1.6:signal:eitherRail:race 19:0:gate
esperar|Hay que esperar a que se ponga el sol. Frena junto al reloj.|Elige el reloj y no la campana.|8:-1.6:clock:press:rest 8:1.6:bell:miss 21:0:sunset
el enojo|El enojo de la bestia la hace correr. Escapa y salta las cajas.|Salta al ver el cargamento.|8:1.6:dragon:touch:pursuit 15:0:stack:jump 23:-1.6:lamp:press:free
fácil|La ruta fácil usa la rampa. Salta en el resorte para volar sobre el agua.|El tronco no da impulso.|8:-1.6:spring:jump:bounce 8:1.6:log:miss 17:0:pool 24:1.6:flag:touch:finish
perdonar|Aprende a perdonar. Da pan a tus dos rivales al bajar del carro.|Elige el pan para los dos.|8:1.6:bread:press:bread 8:-1.6:gift:miss 15:0:guard:deliver 23:-1.6:neighbor:deliver
creer|Vuelve a creer. Toma la luz y cruza las espinas hacia el ascensor.|La lámpara apagada no protege.|8:-1.6:lamp:press:aura 8:1.6:darkLamp:miss 15:0:thorn:shield 23:1.6:lift:press:hoist
largo|Sigue el paso largo por las tres piedras del camino de salida.|Evita el tronco de la izquierda.|8:1.6:stone:jump 8:-1.6:log:miss 15:0:rock:jump 23:-1.6:stone:jump
seguramente|Seguramente el minero espera noticias. Entrega la carta a la paloma blanca.|El cuervo regresa al túnel.|8:-1.6:mail:press:mail 19:1.6:dove:deliver 19:-1.6:crow:miss
además|Además del farol busca una luciérnaga. Guíala hasta la lámpara de salida.|La abeja no da luz.|8:1.6:firefly:press:torch 8:-1.6:bee:miss 17:0:darkLamp:press:torch 24:-1.6:gate
`,[[1,8,-1.6,'bayGem'],[12,16,0,'capGem'],[18,8,-1.6,'capGem'],[6,1,0,'mana']])
