import {depthPath} from '../depth-script.ts'
export const enchanted=depthPath(35,'La Tierra Encantada','La Encrucijada del Adulador','La Última Jornada',['El brezo','El enjambre','La niebla viajera','Bajo la raíz','El claro'],`
convencer|Intenta convencer al guía. Manda el mapa de las raíces con la paloma.|Usa el mapa y no el libro.|8:1.6:map:press:map 8:-1.6:book:miss 15:0:bell:press:ring 23:-1.6:dove:deliver
la culpa|Deja la culpa atrás. Escapa de la sombra y salta el tronco hasta el farol.|No pares en el tronco.|8:-1.6:dragon:touch:pursuit 15:0:log:jump 23:1.6:lamp:press:free
el discernimiento|Usa el discernimiento para escoger el documento con sello y llevarlo a la torre.|La otra hoja está en blanco.|8:1.6:sealed:press:paper 8:-1.6:paper:miss 16:0:stamp:press 23:-1.6:castle:deliver
contradecir|Para contradecir al guía que dice que no hay luz, lleva el insecto luminoso a la lámpara.|Busca el insecto que brilla.|8:-1.6:firefly:press:torch 8:1.6:bee:miss 20:1.6:darkLamp:press:torch
el arrepentimiento|Muestra el arrepentimiento. Regresa a liberar a los dos niños de los globos.|Busca las estrellas del rescate.|8:1.6:balloon:press:free 20:-1.6:balloon:press:free
la fidelidad|Demuestra la fidelidad al médico. Cruza con la venda hasta la clínica alta.|Elige la venda limpia.|8:-1.6:bandage:press:bandage 8:1.6:scarf:miss 16:0:spring:jump:bounce 23:1.6:hospital:deliver
el pecado|Huye del pecado. Evita la tentación del tesoro y salta las cajas.|Corre hacia la luz entre las ramas.|8:1.6:snake:touch:pursuit 8:-1.6:chest:miss 15:0:crate:jump 23:-1.6:lamp:press:free
la injusticia|Corrige la injusticia de la balanza. Empuja la pesa hasta la placa central.|No abandones el peso.|8:0:statue:press:shove 19:0:pad:pushEnd
el castigo|Termina el castigo. Sube con la llave grande y abre la celda.|La llave de flecha es pequeña.|8:-1.6:bigKey:press:bigKey 8:1.6:arrowKey:miss 16:0:stairs:jump 23:1.6:lock:deliver:free
por consiguiente|El puente se hundió. Por consiguiente envía el aviso con la paloma.|El cuervo va hacia el puente.|8:1.6:mail:press:mail 19:-1.6:dove:deliver 19:1.6:crow:miss
advertir|Para advertir del enjambre toca las campanas sobre el camino.|Salta bajo las dos campanas.|8:-1.6:bell:jump:ring:1.5 19:1.6:bell:jump:ring:1.5
la envidia|La envidia despierta al león. Salta el cargamento y refúgiate en el árbol.|Salta frente al saco.|8:1.6:lion:touch:pursuit 15:0:sack:jump 23:-1.6:pine:touch:free
el pobre|El pobre viajero está herido. Busca agua y mantén Acción para ayudarlo.|Usa agua limpia.|8:-1.6:water:press:jug 8:1.6:mud:miss 18:1.6:injured:heal
el gobierno|El gobierno manda un guía. Salta dos veces como el guardia de la ciudad.|Busca al guardia uniformado.|7:1.6:guard 7:-1.6:child:miss 15:0:stone:jump 23:-1.6:rail:jump
el huérfano|El huérfano tiene hambre. Dale pan y comparte el resto con su cuidadora.|Primero busca la hogaza en el claro.|8:-1.6:bread:press:bread 8:1.6:egg:miss 15:0:child:deliver 22:1.6:mother:deliver
oprimir|Para oprimir el interruptor empuja la caja de la escalera hasta el centro.|No dejes la caja a un lado.|8:0:crate:press:shove 20:0:pad:pushEnd
consolar|Para consolar a los niños baja los dos globos atrapados en el árbol.|Activa las estrellas a ambos lados.|9:1.6:balloon:press:free 20:-1.6:balloon:press:free
la lealtad|Muestra la lealtad de un amigo. Lleva la medicina a la clínica por el puente.|Salta en el centro de la pasarela.|8:-1.6:medicine:press:medicine 8:1.6:oil:miss 15:0:bridge:jump 23:1.6:hospital:deliver
el rencor|Deja el rencor. Escapa del gigante y salta el carro de ramas.|Busca la salida del túnel.|8:1.6:maul:touch:pursuit 15:0:wagon:jump 23:-1.6:tunnel:touch:free
la serenidad|Recupera la serenidad. Descansa junto al arroyo hasta el ocaso.|El banco está lejos del enjambre.|9:-1.6:chair:press:rest 9:1.6:bee:miss 21:0:sunset
a propósito|Apagaron el farol a propósito. Busca una luciérnaga para encenderlo.|No sigas a las abejas.|8:1.6:firefly:press:torch 8:-1.6:bee:miss 20:-1.6:darkLamp:press:torch
puesto que|Puesto que falta el sello, recupera la carta y llévala a la torre.|Necesitas el correo del guía.|8:-1.6:mail:press:mail 8:1.6:book:miss 16:0:stamp:press 23:1.6:castle:deliver
la voluntad|Expresa la voluntad de seguir. Envía la respuesta con la paloma del claro.|Elige el ave de plumas blancas.|8:1.6:paper:press:paper 19:-1.6:dove:deliver 19:1.6:crow:miss
el misterio|Resuelve el misterio. Ilumina la escalera escondida y salta hasta el arco.|La luz descubre los escalones.|8:-1.6:lamp:press:torch 8:1.6:moon:miss 15:0:steps:jump:lift 24:1.6:arch
`,[[0,8,1.6,'bayGem'],[5,16,0,'capGem'],[17,15,0,'capGem']])
