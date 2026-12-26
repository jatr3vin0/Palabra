import {depthPath} from '../depth-script.ts'
export const lions=depthPath(17,'El Paso de los Leones Encadenados','El Paso del Gigante Grim','El Palacio y los Gigantes',['Tras la cerca','Los huecos de piedra','Dos rugidos','La isla de sombra','El último farol'],`
mercader|El mercader vende imanes. Toma uno y atrae las cinco monedas.|El cartero lleva cartas.|8:-1.5:shop:press:magnet 8:1.5:mail:miss 19:1:coin:touch:five
camisa|Ponte la camisa azul para cruzar las espinas.|El vestido no protege los brazos.|9:1.5:shirt:press:aura 9:-1.5:dress:miss 18:0:thorn:shield
cuesta|Baja la cuesta en el carro y salta los dos troncos.|Usa el carro en la parte alta.|7:1.3:wagon:press:cart 14:0:log:jump 23:-1.2:log:jump
esta|Esta flecha señala el este. Trepa por la cuerda de ese lado.|La otra lleva al oeste.|8:1.5:east 8:-1.5:west:miss 16:1.5:chain:jump:wind 23:0:flag
cara|Busca la cara alegre. Activa las estrellas para soltar los dos globos.|El niño herido no sonríe.|8:-1.4:wave 8:1.4:injured:miss 15:0:balloon:press:free 23:1.4:balloon:press:free
médico|Recoge el pan del médico y repártelo a dos pacientes.|Busca la señal de la clínica.|8:1.5:hospital:press:bread 8:-1.5:school:miss 15:.3:injured:deliver 22:-1.3:child:deliver
sombrero|El sombrero ancho te protege del sol. Pasa por la zona iluminada.|La corona no da sombra.|9:-1.5:hat:press:aura 9:1.5:crown:miss 19:1:sunrise:shield
abuelo|El abuelo salta sobre dos piedras. Sigue su ejemplo.|El niño cruza por otro sitio.|8:1.6:neighbor 8:-1.5:child:miss 15:.4:stone:jump 23:-1:rock:jump
dinero|Recupera el dinero perdido con el imán y llévalo al puesto.|La brújula solo indica el norte.|8:-1.5:magnet:press:magnet 8:1.5:north:miss 15:0:coin:touch:five 23:1.7:shop:press
ese|Ese árbol alto marca la cuerda. Trepa y entra en el hueco de piedra.|El brote es bajo.|8:1.6:pine 8:-1.6:sapling:miss 15:1:chain:jump:wind 23:2:arch
te levantas|Te levantas temprano. Pisa el sol y sube los escalones hasta la bandera.|La luna marca la noche.|8:-1.6:sunrise:press 8:1.6:moon:miss 15:0:steps:jump:step 23:1.5:flag
abrigo|Recoge el abrigo rojo y atraviesa el viento frío.|La camisa es demasiado fina.|8:1.5:coat:press:aura 8:-1.5:shirt:miss 19:0:gust:shield
me lavo|Me lavo las manos con agua. Llena la cubeta y llévala al lavabo.|No uses el aceite.|8:-1.5:fountain:press:jug 8:1.5:oil:miss 16:0:bridge:dip 24:1.5:bath:deliver
me despierto|Me despierto cuando suena la campana. Hazla sonar con la cabeza.|El reloj aún no suena.|9:1.6:bell:jump:ring:1.5 9:-1.5:clock:miss 18:0:bed:press
después|Descansa después de pasar la roca y espera el atardecer.|Descansa a la sombra del pino.|7:-1.4:rock:jump 15:0:pine:press:rest 24:1.5:sunset
cena|Come la sopa de la cena y rompe las cajas para abrir el paso.|La jarra tiene agua.|8:1.5:soup:press:strong 8:-1.5:jug:miss 15:0:crate:smash 21:-1:stack:smash
mano|Busca la venda para la mano y sube al dispensario.|El papel no es una venda.|8:-1.5:bandage:press:bandage 8:1.5:paper:miss 16:0:stone:jump 23:1.5:hospital:deliver
pie|Busca el pie herido junto a la bota. Mantén Acción para curarlo.|Espera hasta terminar de vendar.|8:1.6:boot 8:-1.5:hat:miss 18:1.6:injured:heal:free
me duele|«Me duele», dice el niño. Libera primero su globo y luego el de su hermana.|Empieza por la venda.|8:-1.5:bandage 8:1.5:flower:miss 15:-1:balloon:press:free 23:1:balloon:press:free
primo|Tu primo sujeta la placa. Corre hasta el botón verde.|El botón rojo cierra la salida.|8:1.6:child:press:dash 17:0:greenTile:dash 17:-1.6:redTile:miss 24:0:gate
amiga|Sigue a tu amiga de la cinta y repite sus dos saltos.|Es la que lleva el lazo.|8:-1.5:scarf 8:1.5:hat:miss 15:0:stone:jump 23:1.5:log:jump
mis|Mis cartas viajan en el carro. Lánzalas desde la raya dorada.|Toca justo antes del carro.|8:1.5:mail:press:mail 8:-1.5:book:miss 21:0:wagon:toss:coins
nuestros|Nuestros carros llevan trigo. Sube al del trigo y evita las vallas.|El otro lleva fruta.|7:-1.5:wheat:press:cart 7:1.5:apple:miss 15:0:rail:jump 23:1.3:rail:jump
generoso|Sé generoso. Comparte el pan con el guardia y con el niño.|Elige el pan antes de pasar la puerta.|8:1.4:bread:press:bread 8:-1.4:rock:miss 15:0:guard:deliver 23:-1.4:child:deliver
celoso|Escapa del león celoso. Salta la carga y alcanza el farol.|Corre por la curva sin parar.|8:-1.5:lion:touch:pursuit 15:0:crate:jump 24:1.5:lamp:press:free
`,[[3,16,1.5,'capGem'],[16,16,0,'capGem'],[19,8,1.6,'bayGem'],[7,2,1,'mana'],[12,8,-1.5,'chest']])
