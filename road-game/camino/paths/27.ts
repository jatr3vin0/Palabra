import {depthPath} from '../depth-script.ts'
export const saltRoad=depthPath(27,'El Pilar de Sal','La Mina de Plata de Demas','Las Tentaciones del Camino',['La primera ráfaga','El espinazo','La abertura','El anillo','La cima blanca'],`
la herida|Cubre la herida con la venda y mantén Acción para curarla.|No pongas sal en la herida.|8:-1.6:bandage:press:bandage 8:1.6:salt:miss 19:1.5:injured:heal
el almuerzo|Recoge el almuerzo en la mesa y rompe el cajón de agua.|Elige la comida preparada.|9:1.6:meal:press:strong 9:-1.6:pan:miss 20:0:crate:smash
la camisa|Elige la camisa azul para cruzar la primera ráfaga.|El abrigo rojo pesa más.|9:-1.6:shirt:press:aura 9:1.6:coat:miss 20:1:gust:shield
tener sed|Al tener sed bebe agua para recuperar fuerzas y romper las cajas.|La sal aumenta la sed.|8:1.5:water:press:strong 8:-1.5:salt:miss 16:0:crate:smash 21:-1.5:stack:smash
el sombrero|Atrapa el sombrero que vuela y protégete del sol.|La bota no cubre la cabeza.|9:-1.5:hat:press:aura 9:1.5:boot:miss 18:1.5:sunrise:shield
necio|El gigante necio te persigue. Deslízate y salta el saco de sal.|Evita la carga y llega al refugio.|8:1.6:maul:touch:pursuit 16:0:sack:jump 23:-1.5:arch:door:free
pensar|Para pensar en la respuesta frena junto al libro. Entrega la nota a la paloma.|La abeja no lleva mensajes.|7:-1.6:book:press:mail 19:1.6:dove:deliver 19:-1.6:bee:miss
el vino|Protege el vino de la bodega. Come uvas para romper la caja y guardar la botella.|Busca las uvas de la vid.|8:1.6:grape:press:strong 8:-1.6:apple:miss 16:0:crate:smash 23:-1.5:bottle:press
probarse|Para probarse las botas hay que pisar el cuero. Cruza la sal afilada.|Elige las botas del puesto.|8:-1.6:boot:press:aura 8:1.6:hat:miss 20:1.5:thorn:shield
la fuerza|Usa la fuerza para empujar el bloque central hasta la placa.|Conserva el centro detrás del bloque.|8:0:crate:press:shove 19:0:pad:pushEnd
la bendición|Lleva la bendición escrita hasta la clínica sobre la abertura.|Recoge el mensaje y salta la grieta.|8:1.6:paper:press:mail 8:-1.6:rock:miss 16:0:stone:jump 23:-1.6:hospital:deliver
ahorrar|Para ahorrar recoge cinco monedas con el imán y deposítalas en el cofre.|No busques la llave.|8:-1.6:magnet:press:magnet 8:1.6:key:miss 15:0:coin:touch:five 23:1.6:chest:press
probar|Puedes probar el queso del pastor. Rompe el cajón para compartirlo.|El jabón no se come.|8:1.6:cheese:press:strong 8:-1.6:soap:miss 20:-1.5:crate:smash
el manto|Sujeta el manto y pasa por el viento entre las dos rocas.|La camisa no llega a cubrirte.|8:-1.6:cloak:press:aura 8:1.6:shirt:miss 16:0:gust:shield 22:1.5:rock
el pasado|El pasado está en el libro. Léelo a la sombra hasta el ocaso.|La hoja nueva está vacía.|8:1.6:book:press:rest 8:-1.6:paper:miss 21:0:sunset
prometer|Después de prometer ayuda busca agua y mantén Acción junto al herido.|Evita el agua salada.|8:-1.6:fountain:press:jug 8:1.6:salt:miss 19:1.6:injured:heal
la promesa|Cumple la promesa de llevar pan a los dos vigías del anillo.|Elige la hogaza sin cortar.|8:1.6:bread:press:bread 8:-1.6:cheese:miss 15:0:guard:deliver 23:-1.6:neighbor:deliver
sabroso|El pastel sabroso te da fuerza. Rompe la caja en la curva.|No tomes harina cruda.|8:-1.6:cake:press:strong 8:1.6:sack:miss 18:1.6:crate:smash
la paz|Sigue la paloma de la paz y libera los dos globos.|El cuervo no trae paz.|7:1.6:dove 7:-1.6:crow:miss 14:0:balloon:press:free 23:-1.6:balloon:press:free
valiente|Sé valiente. Recoge el escudo y cruza la última ráfaga.|Busca la estrella del escudo.|8:-1.6:shield:press:aura 8:1.6:bag:miss 16:0:gust:shield 23:1.6:arch:jump
temer|No hay que temer a la roca. Salta el cargamento y alcanza el pilar.|Busca la salida firme.|8:1.6:boulder:touch:pursuit 15:0:crate:jump 23:-1.6:flag:touch:free
equivocarse|Para no equivocarse guía la luz al farol del oeste.|Busca la luciérnaga y gira a la izquierda.|8:0:firefly:press:torch 19:-1.6:darkLamp:press:torch 19:1.6:darkLamp:miss
sin embargo|El viento borró la nota. Sin embargo queda otra. Recógela y séllala en la torre.|Busca el papel junto al pilar.|8:1.6:paper:press:mail 8:-1.6:book:miss 15:0:stamp:press 23:-1.6:castle:deliver
aunque|Aunque sople el viento entrega el mensaje al ave blanca.|Evita el pájaro negro.|8:-1.6:mail:press:mail 20:1.6:dove:deliver 20:-1.6:crow:miss
`,[[0,8,-1.6,'bayGem'],[10,16,0,'capGem'],[22,15,0,'bayGem']])
