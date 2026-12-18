# Fixed arcade voice audit

The Túnel review restored nine existing lines. The follow-up restored another 298 missing narrator recordings for existing text, including game names, short instructions, the spoken introductions and in-game calls. No script wording or vocabulary changed.

Run `node scripts/qa/check-game-cues.cjs` from the repository root after the static build. With that build serving on port 8123, use `BROWSER_AUDIO=1` to decode each asset in Chromium and WebKit. The check covers 55 registered games, the referenced fixed cue families and the three villain decoys. All 937 distinct voice and text pairs resolved in both manifests and passed both decoder and signal checks.

This does not measure pronunciation, prove a call plays at the right moment, or cover the entire dynamic vocabulary. The new recordings are draft narrator audio. Keep them on the list for listening review.

## Additional restored recordings

| Existing text | Reference |
| --- | --- |
| veintiuno | buscaminas opening |
| veintidós | buscaminas opening |
| veintitrés | buscaminas opening |
| veinticuatro | buscaminas opening |
| veinticinco | buscaminas opening |
| La llave roja | laberinto key |
| La llave azul | laberinto key |
| Descifra la palabra. Verde confirma la posición. Amarillo indica otra posición. | adivina guide |
| ¿Cómo se juega? Descifra la palabra. Verde confirma la posición. Amarillo indica otra posición. | adivina guide question |
| Clave de colores | adivina name |
| Completa el puente. Escuchar la palabra cuesta un tramo de cuerda. | ahorcado guide |
| ¿Cómo se juega? Completa el puente. Escuchar la palabra cuesta un tramo de cuerda. | ahorcado guide question |
| Sube por los arcos. La gema indicada detiene la inundación. | arcoiris guide |
| ¿Cómo se juega? Sube por los arcos. La gema indicada detiene la inundación. | arcoiris guide question |
| Puentes de luz | arcoiris name |
| El cielo | ascent.ts |
| El espacio | ascent.ts |
| Cien | ascent.ts |
| Doscientos | ascent.ts, classic.ts |
| El murciélago | ascent.ts |
| Cohete | ascent.ts |
| ¡Aléjate! | ascent.ts |
| ¡Vuela! | ascent.ts, cascade.ts |
| Corre hasta la bandera. Consigue equipo con la palabra que oyes. | aventura guide |
| ¿Cómo se juega? Corre hasta la bandera. Consigue equipo con la palabra que oyes. | aventura guide question |
| Recoge suministros, esquiva con piruetas y aterriza sobre el verde. | aviones guide |
| ¿Cómo se juega? Recoge suministros, esquiva con piruetas y aterriza sobre el verde. | aviones guide question |
| Lleva cada pedido al cliente antes de que se acabe su paciencia. | bandejas guide |
| ¿Cómo se juega? Lleva cada pedido al cliente antes de que se acabe su paciencia. | bandejas guide question |
| Recoge los premios que oyes y sube al rescate. Salta los barriles. | barriles guide |
| ¿Cómo se juega? Recoge los premios que oyes y sube al rescate. Salta los barriles. | barriles guide question |
| Rosa | belfry.ts |
| Azul | belfry.ts, citadel.ts, frost.ts, lagoon.ts, prism.ts, roost.ts |
| Completa líneas. Usa la palabra que oyes para frenar la caída. | bloques guide |
| ¿Cómo se juega? Completa líneas. Usa la palabra que oyes para frenar la caída. | bloques guide question |
| Atrae guardianes con chispas. Busca la herramienta indicada y escapa. | bombas guide |
| ¿Cómo se juega? Atrae guardianes con chispas. Busca la herramienta indicada y escapa. | bombas guide question |
| Galería de chispas | bombas name |
| Apunta y junta tres burbujas iguales. La palabra correcta potencia el tiro. | burbujas guide |
| ¿Cómo se juega? Apunta y junta tres burbujas iguales. La palabra correcta potencia el tiro. | burbujas guide question |
| Otra vez | burbujas.ts, comando.ts, evacuation.ts, jade.ts, rapids.ts |
| Viento a la izquierda | burbujas.ts, cascade.ts |
| Viento a la derecha | burbujas.ts, cascade.ts |
| El tanque | burrow.ts, delta.ts |
| La zanahoria | burrow.ts |
| El tomate | burrow.ts |
| ¡Fantasma! | burrow.ts |
| ¡Arriba! | burrow.ts, canopy.ts, capsulas.ts, comando.ts, garden.ts, relay.ts |
| ¡Abajo! | burrow.ts, capsulas.ts, comando.ts, jade.ts, relay.ts |
| Cuenta peligros vecinos. La señal indica una casilla segura. | buscaminas guide |
| ¿Cómo se juega? Cuenta peligros vecinos. La señal indica una casilla segura. | buscaminas guide question |
| Campo de pistas | buscaminas name |
| Esquiva coches, monta troncos y lleva pasajeros al destino nombrado. | calle guide |
| ¿Cómo se juega? Esquiva coches, monta troncos y lleva pasajeros al destino nombrado. | calle guide question |
| Golpea la campana, atrapa la mejora indicada y vence al búho. | campanas guide |
| ¿Cómo se juega? Golpea la campana, atrapa la mejora indicada y vence al búho. | campanas guide question |
| Dispersión | canopy.ts |
| Láser | canopy.ts, capsulas.ts |
| Fuego | canopy.ts, lagoon.ts |
| Ráfaga | canopy.ts |
| ¡Explota! | canopy.ts, cascade.ts |
| Cerrado | canopy.ts |
| Abierto | canopy.ts |
| Recoge la carga indicada, equípate y ataca el núcleo abierto. | capsulas guide |
| ¿Cómo se juega? Recoge la carga indicada, equípate y ataca el núcleo abierto. | capsulas guide question |
| Velocidad | capsulas.ts |
| Misil | capsulas.ts |
| Doble | capsulas.ts |
| Opción | capsulas.ts |
| Esquiva el tráfico. Recoge la gasolina correcta y llega primero. | carrera guide |
| ¿Cómo se juega? Esquiva el tráfico. Recoge la gasolina correcta y llega primero. | carrera guide question |
| El puerto | carrier.ts |
| El faro | carrier.ts |
| La base | carrier.ts |
| Salta, deslízate y gira hacia la señal nombrada. | carriles guide |
| ¿Cómo se juega? Salta, deslízate y gira hacia la señal nombrada. | carriles guide question |
| Rompe | cascade.ts |
| Divide | cascade.ts |
| Madera | cascade.ts |
| Cristal | cascade.ts |
| Piedra | cascade.ts |
| ¡Escudo roto! | chimes.ts |
| ¡Deprisa! | chimes.ts |
| Destruye el hongo indicado, esquiva arañas y elimina cada segmento. | ciempies guide |
| ¿Cómo se juega? Destruye el hongo indicado, esquiva arañas y elimina cada segmento. | ciempies guide question |
| La tienda | citadel.ts |
| La casa | citadel.ts |
| El taller | citadel.ts |
| Rojo | citadel.ts, frost.ts, lagoon.ts, prism.ts, roost.ts, skyline.ts |
| ¡Bombas! | citadel.ts |
| Bomba | citadel.ts |
| El laberinto grande | classic.ts |
| Cuatrocientos | classic.ts |
| Ochocientos | classic.ts |
| Mil seiscientos | classic.ts |
| Se dispersan | classic.ts |
| ¡A cazar! | classic.ts |
| La cereza | classic.ts |
| La fresa | classic.ts |
| ¡Cuidado con la letra! | codes.ts |
| Junta tres gemas iguales. La palabra correcta frena la caída. | columnas guide |
| ¿Cómo se juega? Junta tres gemas iguales. La palabra correcta frena la caída. | columnas guide question |
| Dispara al robot correcto. Rescata viajeros y destruye torres y núcleo. | comando guide |
| ¿Cómo se juega? Dispara al robot correcto. Rescata viajeros y destruye torres y núcleo. | comando guide question |
| Recoge todos los puntos. La fruta nombrada invierte la persecución. | comecocos guide |
| ¿Cómo se juega? Recoge todos los puntos. La fruta nombrada invierte la persecución. | comecocos guide question |
| Conecta palabras y dibujos. Ilumina el tablero sin cruzar cables. | conecta guide |
| ¿Cómo se juega? Conecta palabras y dibujos. Ilumina el tablero sin cruzar cables. | conecta guide question |
| Camino abierto | crossings.ts |
| Sin tinta | crossings.ts |
| Completa las pistas cruzadas. Toca un cruce para cambiar de dirección. | crucigrama guide |
| ¿Cómo se juega? Completa las pistas cruzadas. Toca un cruce para cambiar de dirección. | crucigrama guide question |
| Letras cruzadas | crucigrama name |
| ¡Ahora! | crystalDuel.ts, delta.ts, evacuation.ts |
| Vuela bajo y lleva viajeros al refugio indicado. | defensor guide |
| ¿Cómo se juega? Vuela bajo y lleva viajeros al refugio indicado. | defensor guide question |
| El puente | delta.ts |
| La torre | delta.ts |
| La cúpula | delta.ts |
| Debajo | delta.ts |
| Entre | delta.ts |
| Plumas | depot.ts |
| Cambia | depot.ts |
| Cubre ambas bases. La caja nombrada abre el atajo desde la estrella. | empuja guide |
| ¿Cómo se juega? Cubre ambas bases. La caja nombrada abre el atajo desde la estrella. | empuja guide question |
| Rebota hasta la cima. La herramienta nombrada te impulsa. | escalada guide |
| ¿Cómo se juega? Rebota hasta la cima. La herramienta nombrada te impulsa. | escalada guide question |
| Derrota a la nodriza. Atrapa la carga nombrada para activar el láser. | escuadron guide |
| ¿Cómo se juega? Derrota a la nodriza. Atrapa la carga nombrada para activar el láser. | escuadron guide question |
| Excava, infla las criaturas, rescata al minero y vuelve al ascensor. | excava guide |
| ¿Cómo se juega? Excava, infla las criaturas, rescata al minero y vuelve al ascensor. | excava guide question |
| Galerías de ámbar | excava name |
| Primero | ferry.ts, roost.ts, squadron.ts, table.ts |
| En medio | ferry.ts |
| Cuarto | ferry.ts |
| Último | ferry.ts |
| Ocupado | ferry.ts |
| Serpiente | ferry.ts, outpost.ts |
| Se hunde | ferry.ts |
| Usa las paletas. Asegura la bola al iluminarse el parachoques indicado. | flipper guide |
| ¿Cómo se juega? Usa las paletas. Asegura la bola al iluminarse el parachoques indicado. | flipper guide question |
| Mesa de estrellas | flipper name |
| Amarillo | frost.ts, prism.ts |
| Verde | frost.ts, prism.ts |
| ¡Granizo! | frost.ts |
| ¡Tormenta! | frost.ts |
| Detrás del pingüino | frost.ts |
| ¡Tres seguidos! | frost.ts |
| La puerta | frost.ts |
| ¡Se derrite! | frost.ts |
| La antorcha | garden.ts |
| El martillo | garden.ts |
| El cofre de oro | garden.ts |
| La campana | garden.ts |
| Revienta grupos con gemas brillantes para atacar al rival. | gemas guide |
| ¿Cómo se juega? Revienta grupos con gemas brillantes para atacar al rival. | gemas guide question |
| Oro | glide.ts, masonry.ts |
| Plata | glide.ts, masonry.ts |
| Bronce | glide.ts |
| Tu amigo | glide.ts |
| En el centro | glide.ts |
| El día | glide.ts |
| La noche | glide.ts |
| Cruza las capas. El pedido indicado te da pimienta para escapar. | hamburguesa guide |
| ¿Cómo se juega? Cruza las capas. El pedido indicado te da pimienta para escapar. | hamburguesa guide question |
| Cocina a contrarreloj | hamburguesa name |
| Arrastra y suelta. La torre nombrada devuelve tu tiro. | honda guide |
| ¿Cómo se juega? Arrastra y suelta. La torre nombrada devuelve tu tiro. | honda guide question |
| Deslízate y dispara. Estaciónate bajo el refugio nombrado para repararlo. | invasores guide |
| ¿Cómo se juega? Deslízate y dispara. Estaciónate bajo el refugio nombrado para repararlo. | invasores guide question |
| Limpio | jade.ts |
| Sucio | jade.ts |
| Verde, luego oro | jade.ts |
| ¡Ninguno! | jade.ts |
| ¡Queda uno! | jade.ts |
| ¡Quedan dos! | jade.ts |
| La estrella | jade.ts |
| Ataca desde arriba y recoge los huevos antes de que nazcan. | justa guide |
| ¿Cómo se juega? Ataca desde arriba y recoge los huevos antes de que nazcan. | justa guide question |
| Justa del cielo | justa name |
| La salchicha | kitchen.ts |
| El huevo | kitchen.ts |
| El pepinillo | kitchen.ts |
| El café | kitchen.ts |
| Las papas fritas | kitchen.ts |
| El helado | kitchen.ts |
| El pan | kitchen.ts |
| La carne | kitchen.ts |
| La lechuga | kitchen.ts |
| ¡Dos capas! | kitchen.ts |
| ¡Tres capas! | kitchen.ts |
| ¡Cuatro capas! | kitchen.ts |
| Pimienta | kitchen.ts |
| Busca llaves en los cofres nombrados. Evita guardianes y alcanza la bandera. | laberinto guide |
| ¿Cómo se juega? Busca llaves en los cofres nombrados. Evita guardianes y alcanza la bandera. | laberinto guide question |
| Rompe ambas paredes. Atrapa el objeto nombrado para ensanchar tu pala. | ladrillos guide |
| ¿Cómo se juega? Rompe ambas paredes. Atrapa el objeto nombrado para ensanchar tu pala. | ladrillos guide question |
| Rayo | lagoon.ts |
| La manzana | lagoon.ts |
| La pera | lagoon.ts |
| La luna | lagoon.ts, table.ts |
| ¡Cuatro a la vez! | lagoon.ts |
| ¡Date prisa! | lagoon.ts |
| El láser | masonry.ts |
| Apunta | masonry.ts |
| El cangrejo | masonry.ts |
| ¡Más rápido! | masonry.ts, orchard.ts, prism.ts |
| Salida | masonry.ts |
| Rompe las rocas. Apunta al mineral nombrado para recuperar un salto. | meteoros guide |
| ¿Cómo se juega? Rompe las rocas. Apunta al mineral nombrado para recuperar un salto. | meteoros guide question |
| Activa la estación indicada. Toca delante de los cometas para detenerlos. | misiles guide |
| ¿Cómo se juega? Activa la estación indicada. Toca delante de los cometas para detenerlos. | misiles guide question |
| Escudo de la ciudad | misiles name |
| Lanza el módulo por ranuras y protege el lado indicado. | modulo guide |
| ¿Cómo se juega? Lanza el módulo por ranuras y protege el lado indicado. | modulo guide question |
| Dispara al núcleo nombrado. Sobrevive y escapa por el portal. | neon guide |
| ¿Cómo se juega? Dispara al núcleo nombrado. Sobrevive y escapa por el portal. | neon guide question |
| Lanza nieve. Empuja las bolas. El paquete indicado duplica tu fuerza. | nieve guide |
| ¿Cómo se juega? Lanza nieve. Empuja las bolas. El paquete indicado duplica tu fuerza. | nieve guide question |
| Alud de palabras | nieve name |
| La primavera | orchard.ts |
| El verano | orchard.ts |
| El otoño | orchard.ts |
| La manzana que corre | orchard.ts |
| El picante | orchard.ts |
| ¡Por poco! | orchard.ts |
| Va a nacer | orchard.ts |
| Recto | outpost.ts |
| Rodante | outpost.ts |
| Apunta, mantén y suelta. Las piedras nombradas guardan tu avance. | piedras guide |
| ¿Cómo se juega? Apunta, mantén y suelta. Las piedras nombradas guardan tu avance. | piedras guide question |
| Junta cuatro colores iguales. Elimina los virus antes de quedarte sin dosis. | pildoras guide |
| ¿Cómo se juega? Junta cuatro colores iguales. Elimina los virus antes de quedarte sin dosis. | pildoras guide question |
| Dora la pirámide. Activa la runa indicada para congelar guardianes. | piramide guide |
| ¿Cómo se juega? Dora la pirámide. Activa la runa indicada para congelar guardianes. | piramide guide question |
| Cumbres de jade | piramide name |
| Atrapa criaturas. Revienta la burbuja indicada para crear una reacción en cadena. | pompas guide |
| ¿Cómo se juega? Atrapa criaturas. Revienta la burbuja indicada para crear una reacción en cadena. | pompas guide question |
| Pompas de luna | pompas name |
| Naranja | prism.ts |
| Añil | prism.ts |
| Violeta | prism.ts |
| Isla de insectos | prism.ts |
| Isla de combate | prism.ts |
| Isla de monstruos | prism.ts |
| Isla de juguetes | prism.ts |
| La hoja | rapids.ts |
| La libélula | rapids.ts |
| La selva | ravine.ts |
| El templo | ravine.ts, templeDeck.ts |
| El río | ravine.ts |
| Despacio | ravine.ts |
| Atrapa la mejora indicada, cambia de disparo y destruye tres núcleos. | rayo guide |
| ¿Cómo se juega? Atrapa la mejora indicada, cambia de disparo y destruye tres núcleos. | rayo guide question |
| Guiado | relay.ts |
| Terrestre | relay.ts |
| Atrás | relay.ts |
| Frente | relay.ts |
| Gris | roost.ts |
| En la granja | rope.ts |
| En casa | rope.ts |
| En el mercado | rope.ts |
| En el puerto | rope.ts |
| En el parque | rope.ts |
| Recoge el paquete indicado. Esquiva los rayos y apaga la tormenta. | selva guide |
| ¿Cómo se juega? Recoge el paquete indicado. Esquiva los rayos y apaga la tormenta. | selva guide question |
| Vigías de la selva | selva name |
| Come manzanas. La fruta nombrada acorta tu cola. Busca la salida. | serpiente guide |
| ¿Cómo se juega? Come manzanas. La fruta nombrada acorta tu cola. Busca la salida. | serpiente guide question |
| Repite el ritmo. Algunas luces se convierten en palabras. | simon guide |
| ¿Cómo se juega? Repite el ritmo. Algunas luces se convierten en palabras. | simon guide question |
| La escuela | skyline.ts |
| El mercado | skyline.ts |
| La iglesia | skyline.ts |
| Munición | skyline.ts |
| El muro | spores.ts |
| El pasillo | spores.ts |
| El embudo | spores.ts |
| El hongo rojo | spores.ts |
| La cabeza | spores.ts |
| El azul | spores.ts |
| El rojo | spores.ts |
| Abre todo | survey.ts |
| ¡Veinte casillas! | survey.ts |
| Perseguidor | swarm.ts |
| Tejedor | swarm.ts |
| Errante | swarm.ts |
| Luego | table.ts |
| Al final | table.ts |
| El sol | table.ts |
| ¡Agarra! | table.ts |
| Golpea la plataforma por debajo. Patea la tortuga que oyes. | tuberias guide |
| ¿Cómo se juega? Golpea la plataforma por debajo. Patea la tortuga que oyes. | tuberias guide question |
| Gira, ventila el conducto indicado y desciende sin tocar espinas. | tunel guide |
| ¿Cómo se juega? Gira, ventila el conducto indicado y desciende sin tocar espinas. | tunel guide question |
| Pulso | valley.ts |
| La caja | vault.ts |
| El barril | vault.ts |
| ¡Más alcance! | vault.ts |
| Te sigue | vault.ts |
| Toca para subir. La pluma nombrada te protege de un choque. | vuelo guide |
| ¿Cómo se juega? Toca para subir. La pluma nombrada te protege de un choque. | vuelo guide question |
| Alinea la mira. Desactiva la torre indicada para evitar refuerzos. | zona guide |
| ¿Cómo se juega? Alinea la mira. Desactiva la torre indicada para evitar refuerzos. | zona guide question |
| Zona celeste | zona name |
