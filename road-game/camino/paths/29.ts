import {depthPath} from '../depth-script.ts'
export const meadow=depthPath(29,'El Prado del Atajo','El Río de Dios','Las Tentaciones del Camino',['La hierba seca','El atajo','El agua sube','Las cercas','Camino al castillo'],`
la mentira|Tacha la mentira y entrega la carta corregida a la paloma.|Usa la tiza y no el pincel.|8:1.6:chalk:press:mail 8:-1.6:ink:miss 15:0:rail:jump 23:-1.6:dove:deliver
el fracaso|Evita el fracaso. Deja atrás a la bestia y salta la carga del molino.|Busca la bandera antes de que te alcance.|8:-1.6:dragon:touch:pursuit 15:0:sack:jump 23:1.6:flag:touch:free
cumplir|Para cumplir el encargo sube por la cuerda del norte y lleva la carta.|No tomes el camino del sur.|7:1.6:north:press:mail 7:-1.6:south:miss 15:0:chain:jump:wind 23:-1.6:slot:deliver
la tierra|Planta la semilla en la tierra y rebota sobre la flor del arroyo.|Busca tierra oscura y no arena.|7:-1.5:seed:press:seed 14:0:soil:deliver 14:1.6:sand:miss 22:1.5:flower:jump:bounce
el problema|El problema es la oscuridad. Lleva una luciérnaga al farol de la cerca.|El sol ya se ocultó.|8:1.6:firefly:press:torch 8:-1.6:bee:miss 19:-1.5:darkLamp:press:torch
el jefe|El jefe salta la cerca dos veces. Sigue sus pasos secos.|Sigue al hombre del bastón.|7:-1.6:neighbor 7:1.6:child:miss 15:0:rail:jump 23:1.6:rail:jump
la tormenta|Huye de la tormenta. Salta el carro y alcanza la casa seca.|No te detengas en el agua.|7:1.6:storm:touch:pursuit 15:0:wagon:jump 23:-1.6:house:door:free
la tarea|Recoge la tarea y lánzala al carro del maestro desde la marca.|Toca al llegar a la línea.|8:-1.6:paper:press:paper 8:1.6:map:miss 20:0:wagon:toss:coins
obedecer|Para obedecer al guía toma la izquierda y sube por la cuerda de la cerca.|Sigue la flecha del oeste.|8:-1.6:west 8:1.6:east:miss 17:0:chain:jump:wind 24:1.6:guard
la comunidad|Ayuda a la comunidad a soltar los dos globos del prado.|Lanza una estrella desde cada orilla.|9:1.6:balloon:press:free 20:-1.6:balloon:press:free
la hospitalidad|Practica la hospitalidad. Trae una cobija seca al hospital de la loma.|Salta la cerca de entrada.|8:-1.6:linen:press:linen 8:1.6:water:miss 16:0:rail:jump 23:1.6:hospital:deliver
la oración|Después de la oración tu amigo sujeta la placa. Corre al botón de la capilla.|La escuela está cerrada.|8:1.6:child:press:dash 18:0:chapel:dash 18:-1.6:school:miss
el sermón|El sermón comienza al sonar la campana. Salta para tocarla y busca el libro.|El tambor no da la señal.|9:-1.6:bell:jump:ring:1.4 9:1.6:drum:miss 20:1.6:book:press
la unidad|Mantengan la unidad. Recoge la venda y mantén Acción para curar al último del grupo.|Espera junto al compañero.|8:1.6:bandage:press:bandage 8:-1.6:stick:miss 18:-1.6:injured:heal
la sequía|Combate la sequía. Entra por el arco cálido y derrite el hielo del pozo.|El arco lunar no da calor.|8:-1.6:sunGate:door:torch 8:1.6:moonGate:miss 16:0:ice:press:thaw 23:1.6:well
cosechar|Antes de cosechar planta el grano y rebota sobre el brote hasta el trigo.|Elige la semilla.|7:1.6:seed:press:seed 7:-1.6:rock:miss 14:0:sprout:jump:bounce 23:-1.6:wheat:press
la raíz|Saca la raíz de la tierra y lánzala para romper la barrera de ramas.|Recoge la zanahoria por las hojas.|8:-1.6:carrot:press:carrot 8:1.6:apple:miss 20:0:branch:toss:free
la dificultad|Supera la dificultad del muro. Pisa la placa, sube y alcanza el banderín.|La placa roja es una trampa.|7:1.6:greenTile:press 7:-1.6:redTile:miss 15:0:stairs:jump:lift 23:-1.6:flag
arreglar|Para arreglar la cerca empuja el tablón por el centro hasta el soporte.|Sigue detrás de las tablas.|8:0:boards:press:shove 19:0:pad:pushEnd
la tentación|Resiste la tentación del cofre. Escapa del gigante y salta las cajas.|Busca la salida sin detenerte.|8:-1.6:maul:touch:pursuit 8:1.6:chest:miss 15:0:crate:jump 23:1.6:gate:door:free
la prueba|La prueba final de salto empieza en el resorte. Pasa sobre el arroyo.|No caigas en el barro.|8:1.6:spring:jump:bounce 8:-1.6:mud:miss 17:0:pool 24:-1.6:flag
luchar|Para luchar contra el viento ponte el manto y cruza la cresta.|La bufanda es demasiado corta.|8:-1.6:cloak:press:aura 8:1.6:scarf:miss 19:1.6:gust:shield
la consecuencia|Anota la consecuencia del atajo y sella el informe en la torre.|Busca el informe en papel.|8:1.6:paper:press:paper 8:-1.6:book:miss 15:0:stamp:press 23:-1.6:castle:deliver
demostrar|Para demostrar que llegaste manda la insignia con el ave blanca.|El cuervo no llega a la torre.|8:-1.6:crest:press:crest 20:1.6:dove:deliver 20:-1.6:crow:miss
admitir|Para admitir al viajero guía la luz hasta el farol y abre la puerta.|La polilla no ilumina el arco.|7:1.6:firefly:press:torch 7:-1.6:butterfly:miss 16:0:darkLamp:press:torch 23:-1.6:gate:press:free
`,[[2,7,1.6,'bayGem'],[5,15,0,'capGem'],[10,16,0,'capGem']])
