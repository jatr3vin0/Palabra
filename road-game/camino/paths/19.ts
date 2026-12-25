import {depthPath} from '../depth-script.ts'
export const valley=depthPath(19,'El Valle de la Humillación','El Palacio Hermoso','El Palacio y los Gigantes',['Ascuas','La cueva de basalto','Losas del farol','Los sellos de Apolión','La cresta tranquila'],`
vende|La tienda vende imanes. Atrae las cinco monedas del mostrador.|La otra tienda vende flores.|9:1.6:magnet:press:magnet 9:-1.6:flower:miss 19:0:coin:touch:five
vestido|Ponte el vestido de lana y pasa sobre el hielo.|La camisa no abriga bastante.|8:-1.5:dress:press:aura 8:1.5:shirt:miss 18:0:ice:shield
estos|Sigue estos dos faroles rojos y trepa por la cuerda del fondo.|Sigue el rojo desde la primera marca.|8:1.6:redDye 8:-1.6:blueDye:miss 15:.5:lamp:press 23:-1.5:chain:jump:wind
cuerpo|Mueve el cuerpo de lado a lado y dispara las estrellas hacia los dos globos.|Empieza por la izquierda.|8:-1.6:balloon:press:free 19:1.6:balloon:press:free
ojo|Cubre el ojo del viajero. Lleva una venda al dispensario de la colina.|El pañuelo no está limpio.|8:1.5:bandage:press:bandage 8:-1.5:scarf:miss 16:0:rock:jump 23:-1.5:hospital:deliver
tío|Tu tío salta por la entrada de la cueva. Repite sus dos saltos.|El niño espera junto al río.|8:-1.5:neighbor 8:1.5:child:miss 15:-1.5:log:jump 23:0:log:jump
falda|Elige la falda de cuero y pasa sobre la maleza.|El pantalón es de seda.|9:1.6:skirt:press:aura 9:-1.6:pants:miss 19:0:thorn:shield
malo|El dragón malo vigila la cueva. Despiértalo y escapa saltando el cargamento.|Salta antes de tocar la carga.|8:-1.5:dragon:press:pursuit 16:0:crate:jump 23:1.5:gate:door:free
caro|El carro caro cuesta diez. Sube y evita los dos obstáculos.|Dos monedas pagan el viaje barato.|8:1.5:#10:press:cart 8:-1.5:#2:miss 15:0:rail:jump 23:-1.4:log:jump
color|Dale color al camino. Salta por tres faroles con el tinte azul.|Evita el rojo.|6:-1.5:blueDye:touch:blueDye 6:1.5:redDye:miss 12:0:lamp:jump:painted 18:1:lamp:jump:painted 24:0:lamp:jump:painted
esa|Esa roca blanca es el primer escalón. Sube por la cadena y enciende el farol.|El tronco no sostiene la cuerda.|8:1.6:stone 8:-1.6:log:miss 15:0:chain:jump:wind 23:-1.5:lamp:press:torch
cinturón|Ajusta el cinturón para cruzar el vendaval sin perder la bolsa.|La bufanda se suelta.|8:-1.5:belt:press:aura 8:1.5:scarf:miss 16:0:gust:shield 23:1.5:bag:press
nos levantamos|Nos levantamos juntos. Pisa la placa y sube las escaleras hasta la bandera.|La placa verde sube las losas.|8:1.5:greenTile:press 8:-1.5:redTile:miss 15:0:steps:jump:lift 23:-1.5:flag
temprano|Llegaste temprano. Descansa a la sombra hasta que se ponga el sol.|Elige el árbol alto.|9:-1.5:pine:press:rest 9:1.5:stump:miss 21:0:sunset
desayuno|Come el pan del desayuno para romper las cajas y llegar al farol.|El agua no basta.|8:1.6:bread:press:strong 8:-1.6:water:miss 15:0:crate:smash 22:-1.5:lamp:press:torch
pierna|Cura la pierna herida. Mantén Acción hasta terminar la venda.|La bota indica dónde está la lesión.|8:-1.4:boot 15:0:injured:heal:aid
me peino|Me peino con el peine y me pongo el casco antes de pasar las chispas.|Primero el peine.|7:1.4:comb:press 7:-1.5:hat:miss 14:0:helm:press:aura 20:1:fire:shield
enfermo|Lleva pan al enfermo y comparte el resto con su vecino.|Elige pan blando.|7:-1.4:bread:press:bread 7:1.5:apple:miss 13:0:injured:deliver 19:1.4:neighbor:deliver:aid
dolor|Alivia el dolor de los niños. Activa las estrellas de rescate en ambos lados.|Libera a los dos.|8:1.6:balloon:press:free 18:-1.6:balloon:press:free
le duele|Le duele el brazo. Lleva la venda por las losas hasta la clínica.|No uses una cuerda.|7:1.4:bandage:press:bandage 7:-1.5:chain:miss 13:0:stone:jump 19:-1.4:hospital:deliver:aid
prima|Tu prima sujeta la palanca. Corre a la placa antes de que se cierre.|Elige la placa del sol.|8:1.4:girl:press:dash 18:0:sunGate:dash 18:-1.6:moonGate:miss
vecina|La vecina quiere cruzar. Imita sus saltos sobre los dos arroyos.|Salta antes de llegar al agua.|8:-1.4:mother 15:0:pool:jump 23:1.6:pool:jump
sus|Recoge sus cobijas y lánzalas al carro que espera junto a la cresta.|Son las cobijas blancas.|8:1.6:linen:press:linen 8:-1.6:shirt:miss 21:0:wagon:toss:coins
orgulloso|El corredor orgulloso te reta. Salta la carga y cruza la meta antes que él.|Mantén el ritmo hasta la bandera.|8:-1.6:guard:touch:pursuit 15:0:stack:jump 23:1.5:flag:touch:free
`,[[2,15,.5,'bayGem'],[5,15,-1.5,'capGem'],[21,15,0,'capGem'],[11,3,-.8,'mana']])
