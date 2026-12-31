import json, os

SPEC = [
    # --- 1-10 ---
    {
        "id": "derecha", "es": "derecha", "en": "right",
        "existing": "wooden signpost with red arrow pointing right",
        "misunderstandings": ["wood/signpost", "red color", "left (mirror confusion)"],
        "must_show": "unmistakable rightward direction (pointing/turning to the viewer's right)",
        "scenes": [
            {"bg": "magenta", "must": "pointing right, golden hand/glove", "prompt": "a cheerful cartoon white-gloved hand pointing boldly to the right with a small curved golden motion arc on the left"},
            {"bg": "magenta", "must": "blue toy car turning right with curved right arrow", "prompt": "top-down three-quarter view of a bright yellow toy car on a small grey road patch curving sharply to the right, with a big glossy green arrow pointing right beside it"},
            {"bg": "magenta", "must": "elderly man with glasses pointing right", "prompt": "a friendly grandfather with white hair and green sweater standing in profile facing right, extending his arm straight to the right with a big bright orange arrow pointing right"}
        ]
    },
    {
        "id": "izquierda", "es": "izquierda", "en": "left",
        "existing": "wooden signpost with blue arrow pointing left",
        "misunderstandings": ["wood/signpost", "blue color", "right (mirror confusion)"],
        "must_show": "unmistakable leftward direction (pointing/turning to the viewer's left)",
        "scenes": [
            {"bg": "magenta", "must": "pointing left, orange cartoon hand", "prompt": "a friendly cartoon yellow-gloved hand pointing boldly to the left with a small curved teal motion arc on the right"},
            {"bg": "magenta", "must": "green bicycle curving left with arrow", "prompt": "three-quarter view of a red toy scooter turning sharply to the left on a tiny cobblestone patch, with a big glossy blue arrow pointing left above it"},
            {"bg": "magenta", "must": "woman in red jacket pointing left", "prompt": "a smiling young woman with curly hair and an orange vest facing left, extending her arm straight to the left with a bold glossy yellow arrow pointing left"}
        ]
    },
    {
        "id": "salta", "es": "salta", "en": "jump!",
        "existing": "girl jumping over a blue puddle with yellow arc",
        "misunderstandings": ["puddle/water", "girl", "running"],
        "must_show": "subject clearly airborne above the ground with upward/arcing jump motion",
        "scenes": [
            {"bg": "magenta", "must": "green frog leaping high in midair", "prompt": "a bright green cartoon frog mid-leap high in the air with hind legs stretched out behind it and a small curved white jump arc underneath"},
            {"bg": "magenta", "must": "boy jumping over a wooden log", "prompt": "a cheerful boy with curly dark hair in an orange T-shirt leaping high in midair over a small brown fallen log, both feet clearly off the ground"},
            {"bg": "magenta", "must": "orange cat springing upward", "prompt": "a playful striped orange tabby cat springing high into the air with paws stretched up and curved motion lines under its back paws"}
        ]
    },
    {
        "id": "corre", "es": "corre", "en": "run!",
        "existing": "boy running right with dust puffs",
        "misunderstandings": ["boy", "walking", "jumping"],
        "must_show": "fast forward running stride, leaning forward, speed lines/dust puffs",
        "scenes": [
            {"bg": "magenta", "must": "girl in green shirt sprinting fast", "prompt": "an athletic girl with a ponytail in a green jersey and shorts sprinting fast to the right, leaning forward with knees high and crisp white speed lines behind her"},
            {"bg": "magenta", "must": "golden dog running at full gallop", "prompt": "a happy brown-and-white dog running at full speed to the right, ears flying back, legs stretched in a full stride with little dust puffs behind its paws"},
            {"bg": "magenta", "must": "older man jogging quickly", "prompt": "a fit older man with grey hair in a red tracksuit sprinting energetically to the right, arms pumping, one foot off the ground, with motion lines behind"}
        ]
    },
    {
        "id": "toca", "es": "toca", "en": "touch!",
        "existing": "hand touching a brown puppy's nose",
        "misunderstandings": ["puppy/dog", "nose", "hand", "drum/music"],
        "must_show": "a finger/hand making gentle direct contact with an object, with small contact tap lines",
        "scenes": [
            {"bg": "magenta", "must": "finger touching a glowing glass soap bubble", "prompt": "a child's hand on a visible sleeve gently touching the side of a floating translucent blue soap bubble with one extended index finger and three tiny golden contact spark lines at the fingertip"},
            {"bg": "magenta", "must": "hand touching a wooden door handle/bell button", "prompt": "an adult hand in a green cuff pressing one index finger onto a round brass doorbell button mounted on a small cream wood square, with tiny yellow tap lines at the point of contact"},
            {"bg": "magenta", "must": "girl gently touching a sunflower petal", "prompt": "a little girl in a blue cardigan leaning forward to gently touch a bright yellow sunflower petal with one outstretched fingertip, with subtle white contact sparkles at her finger"}
        ]
    },
    {
        "id": "escucha", "es": "escucha", "en": "listen!",
        "existing": "girl cupping hand behind her ear with sound waves",
        "misunderstandings": ["ear", "girl", "singing/music"],
        "must_show": "someone actively leaning in / cupping ear toward visible sound waves",
        "scenes": [
            {"bg": "magenta", "must": "grandfather cupping ear to listen to a singing bird", "prompt": "a smiling grandfather with a beard in a brown vest cupping his hand behind his ear, leaning toward a tiny blue songbird with three curved golden sound-wave arcs coming from the bird"},
            {"bg": "magenta", "must": "boy pressing ear to a seashell", "prompt": "a curious boy with dark hair in a green sweater holding a large cream spiral seashell against his ear with eyes wide open, tiny curved sound-wave arcs around the shell"},
            {"bg": "magenta", "must": "woman cupping hand to ear listening to a wooden radio", "prompt": "a woman with short dark hair in a teal shirt leaning close and cupping her hand behind her ear next to a vintage brown tabletop radio emitting three curved white sound-wave arcs"}
        ]
    },
    {
        "id": "mira", "es": "mira", "en": "look!",
        "existing": "boy pointing up while girl looks",
        "misunderstandings": ["pointing", "two children", "eye"],
        "must_show": "active looking/observing gaze toward something",
        "scenes": [
            {"bg": "magenta", "must": "girl looking through binoculars", "prompt": "an excited girl with short hair in a red jacket holding glossy blue binoculars up to her eyes and gazing forward intently"},
            {"bg": "magenta", "must": "boy shading eyes looking far away", "prompt": "a boy in a green explorer hat and yellow shirt holding one hand flat above his eyebrows as a visor, leaning forward and peering closely into the distance"},
            {"bg": "magenta", "must": "grandmother peering through a magnifying glass", "prompt": "a cheerful grandmother with silver hair in a blue cardigan leaning down to look closely through a large brass magnifying glass at a tiny green leaf"}
        ]
    },
    {
        "id": "si_2", "es": "sí", "en": "yes",
        "existing": "girl smiling with thumbs up and green checkmark",
        "misunderstandings": ["girl", "happy/smile", "button"],
        "must_show": "clear affirmative agreement (nodding/thumbs-up/green check)",
        "scenes": [
            {"bg": "magenta", "must": "glossy green checkmark badge alone", "prompt": "a bold glossy 3D emerald-green checkmark icon with soft bevels and bright studio rim light, no text"},
            {"bg": "magenta", "must": "smiling man giving double thumbs up", "prompt": "a friendly man with glasses and an orange polo shirt smiling warmly and giving two enthusiastic thumbs up"},
            {"bg": "magenta", "must": "grandmother nodding yes with small green check", "prompt": "a warm grandmother with grey bun and blue sweater smiling and nodding her head up and down with subtle vertical nod motion arcs and a small glossy green checkmark floating beside her"}
        ]
    },
    {
        "id": "no", "es": "no", "en": "no, not",
        "existing": "girl frowning holding up stop palm with red X",
        "misunderstandings": ["girl", "angry/sad", "stop"],
        "must_show": "clear negation/refusal (red X, thumbs down, shaking head no)",
        "scenes": [
            {"bg": "magenta", "must": "glossy red X cross icon", "prompt": "a bold glossy 3D bright red X cross mark with smooth beveled edges and crisp rim lighting, no text"},
            {"bg": "magenta", "must": "boy shaking head with crossed arms", "prompt": "a boy in a blue hoodie shaking his head firmly side to side (with small horizontal shake arcs) and crossing both arms in an X in front of his chest"},
            {"bg": "magenta", "must": "man waving index finger no with red X", "prompt": "a man in a green shirt frowning slightly and wagging his raised index finger side to side with small curved motion arcs and a small red X beside his hand"}
        ]
    },
    {
        "id": "casa", "es": "casa", "en": "house",
        "existing": "small stone cottage with red tiled roof",
        "misunderstandings": ["stone", "cottage only", "castle"],
        "must_show": "clearly a family house/home (distinct architectural styles)",
        "scenes": [
            {"bg": "magenta", "must": "bright yellow wooden suburban house with blue roof", "prompt": "a cozy two-story painted yellow wooden family house with a steep blue shingled roof, white front porch, chimney, and warm glowing windows, floating cleanly"},
            {"bg": "magenta", "must": "whitewashed adobe Mexican-style house with terracotta roof", "prompt": "a charming sunlit white stucco Mexican house with a warm terracotta tile roof, arched wooden front door, and a small potted cactus by the step, floating cleanly"}
        ]
    },
    # --- 11-20 ---
    {
        "id": "rojo", "es": "rojo", "en": "red",
        "existing": "red paint splash",
        "misunderstandings": ["paint/splash", "apple/object instead of color"],
        "must_show": "dominant unmistakable bright red color across completely different objects",
        "scenes": [
            {"bg": "green", "must": "pure red crayon drawing a thick red swatch", "prompt": "a thick glossy bright crimson-red wax crayon leaning against a bold painted bright red brushstroke swatch, pure red theme"},
            {"bg": "green", "must": "bright red balloon, red heart, red ribbon cluster", "prompt": "a bright red glossy rubber balloon tied next to a shiny red lacquered wooden cube and a bright red satin bow, all in the exact same vivid red color"},
            {"bg": "green", "must": "open paint can overflowing with vivid red paint", "prompt": "a small silver metal paint can tilted slightly with thick glossy vivid red paint pouring out and a paintbrush dipped in red paint"}
        ]
    },
    {
        "id": "hola", "es": "hola", "en": "hello",
        "existing": "boy facing front waving hand on grass",
        "misunderstandings": ["boy", "goodbye", "hand"],
        "must_show": "warm welcoming greeting facing the viewer or arriving",
        "scenes": [
            {"bg": "magenta", "must": "grandmother smiling and waving at an open front door", "prompt": "a cheerful grandmother in a warm orange apron standing in an open wooden doorway facing forward, smiling brightly and waving one hand in welcome"},
            {"bg": "magenta", "must": "little girl waving warmly with both hands open", "prompt": "a joyful little girl with pigtails in a green dress facing straight ahead, beaming with a big smile and waving her raised hand enthusiastically with small motion arcs"},
            {"bg": "magenta", "must": "friendly man tipping hat and waving hello", "prompt": "a smiling man in a blue jacket facing forward, lifting his brown hat slightly with one hand and waving cheerfully with the other"}
        ]
    },
    {
        "id": "adios", "es": "adiós", "en": "goodbye",
        "existing": "boy with backpack walking away looking back and waving",
        "misunderstandings": ["hello", "backpack", "walking"],
        "must_show": "clear departure/leaving while waving farewell",
        "scenes": [
            {"bg": "magenta", "must": "woman waving goodbye from a departing train window", "prompt": "the rear end of a cute blue-and-yellow passenger train pulling away down a short track with a smiling woman leaning out the back window waving goodbye with a white handkerchief"},
            {"bg": "magenta", "must": "grandfather walking away along a path waving back", "prompt": "a kind grandfather in a brown coat seen from behind walking away down a small curving footpath, turning his head back over his shoulder to wave farewell"},
            {"bg": "magenta", "must": "girl waving goodbye from a small sailboat sailing away", "prompt": "a small wooden sailboat with a white sail gliding away across a tiny blue water patch, with a girl standing at the stern facing back and waving goodbye"}
        ]
    },
    {
        "id": "leche", "es": "leche", "en": "milk",
        "existing": "glass milk bottle and filled glass",
        "misunderstandings": ["glass/bottle", "water", "white color"],
        "must_show": "unmistakably milk (carton/pitcher/pouring creamy white liquid)",
        "scenes": [
            {"bg": "magenta", "must": "blue-and-white milk carton pouring white milk into a mug", "prompt": "a classic blue-and-white gable-top milk carton (with a tiny cow silhouette icon, no text) tilting to pour a creamy white stream of milk into a yellow ceramic mug"},
            {"bg": "magenta", "must": "ceramic pitcher of white milk beside a bowl of cereal", "prompt": "a rustic cream-and-blue ceramic pitcher brimming with rich white milk, splashing a small crown of white droplets at the top, next to a small white saucer"}
        ]
    },
    {
        "id": "castillo", "es": "castillo", "en": "castle",
        "existing": "grey stone castle with blue conical towers",
        "misunderstandings": ["house", "church", "blue towers"],
        "must_show": "fortified medieval castle with towers, battlements, gate",
        "scenes": [
            {"bg": "magenta", "must": "warm sandstone desert-gold castle with red banners", "prompt": "a grand warm golden-sandstone medieval fortress castle with square crenellated battlements, a wooden drawbridge, and small red triangular flags on its towers"},
            {"bg": "magenta", "must": "white fairy-tale castle with tall spires on a rocky peak", "prompt": "a majestic white stone castle with tall pointed dark-green roofs, arched gatehouse, and stone bridge perched on a small rounded grey cliff"}
        ]
    },
    {
        "id": "verde", "es": "verde", "en": "green",
        "existing": "green paint splash",
        "misunderstandings": ["paint/splash", "leaf/plant"],
        "must_show": "dominant unmistakable vivid green color across varied objects",
        "scenes": [
            {"bg": "magenta", "must": "vivid green crayon with bold green brushstroke", "prompt": "a chunky glossy bright emerald-green wax crayon resting against a thick curving swipe of vivid green paint"},
            {"bg": "magenta", "must": "green paint bucket overflowing with green paint", "prompt": "a shiny silver paint bucket tipped on its side spilling glossy bright leaf-green paint with a green-dipped brush"},
            {"bg": "magenta", "must": "green balloon, green cube, green ribbon cluster", "prompt": "a glossy bright green balloon floating beside a shiny green wooden block and a folded bright green ribbon, all in pure vivid green"}
        ]
    },
    {
        "id": "campo", "es": "campo", "en": "field, country",
        "existing": "fenced golden/green plowed farmland patch",
        "misunderstandings": ["fence", "garden", "hill"],
        "must_show": "open rural countryside/meadow/farm fields",
        "scenes": [
            {"bg": "magenta", "must": "wide sunlit green meadow with wildflowers and distant barn", "prompt": "a floating circular diorama of wide open rolling green countryside fields dotted with tiny yellow wildflowers, a winding dirt track, and a tiny red barn far in the background"},
            {"bg": "magenta", "must": "golden wheat field with hay bales under sunny sky", "prompt": "a floating rounded diorama of a broad golden country field with three neat round hay bales, tall swaying grass, and open farmland stretching back"}
        ]
    },
    {
        "id": "mucho_gusto", "es": "mucho gusto", "en": "pleased to meet you",
        "existing": "man in green and woman in red shaking hands smiling",
        "misunderstandings": ["man/woman", "friends", "handshake/hand only"],
        "must_show": "two diverse people meeting politely with warm handshake/bow and smiles",
        "scenes": [
            {"bg": "magenta", "must": "two children smiling and shaking hands warmly", "prompt": "a smiling boy in a yellow shirt and a smiling girl in a blue dress meeting face to face and shaking hands warmly with tiny golden sparkle lines above their clasped hands"},
            {"bg": "magenta", "must": "elderly woman and young man shaking hands warmly", "prompt": "a friendly silver-haired grandmother in a teal cardigan and a smiling young man in a brown jacket shaking hands politely with warm eye contact and cheerful expressions"},
            {"bg": "magenta", "must": "two women smiling and greeting with handshake", "prompt": "two cheerful women of different ages (one in an orange sweater, one in a navy jacket) shaking hands warmly while smiling at each other, tiny sparkle lines above their handshake"}
        ]
    },
    {
        "id": "olla", "es": "olla", "en": "pot",
        "existing": "grey stainless steel cooking pot with lid",
        "misunderstandings": ["metal/lid", "bucket", "pan"],
        "must_show": "unmistakable cooking pot with two side handles",
        "scenes": [
            {"bg": "magenta", "must": "traditional Mexican terracotta clay cooking pot", "prompt": "a rounded glossy brown-and-terracotta traditional Mexican clay cooking pot (olla de barro) with two curved side handles and gentle warm steam wisps rising from soup inside"},
            {"bg": "magenta", "must": "bright red enamel cast-iron soup pot with lid slightly ajar", "prompt": "a chunky glossy red enameled cast-iron cooking pot with two sturdy loop handles and a matching lid resting slightly tilted on top"}
        ]
    },
    {
        "id": "ventana", "es": "ventana", "en": "window",
        "existing": "open wooden casement window with curtains and flower pot",
        "misunderstandings": ["curtains", "flower", "door"],
        "must_show": "unmistakable window with panes and frame",
        "scenes": [
            {"bg": "magenta", "must": "closed blue-framed sash window showing sunny sky and clouds", "prompt": "a neat four-pane sky-blue wooden sash window closed tightly, showing bright blue daytime sky and two puffy white clouds through the glossy glass panes"},
            {"bg": "magenta", "must": "arched stone cottage window with green shutters", "prompt": "a charming arched cream-framed window with four glass panes reflecting warm sunlight and two hinged dark-green wooden shutters open on either side"}
        ]
    },
    # --- 21-30 ---
    {
        "id": "uva", "es": "uva", "en": "grape",
        "existing": "bunch of purple grapes with green leaf",
        "misunderstandings": ["purple color", "berries"],
        "must_show": "unmistakable grapes (green grapes, single grape cluster, vine)",
        "scenes": [
            {"bg": "magenta", "must": "bunch of glossy bright green grapes on a woody stem", "prompt": "a plump hanging bunch of translucent glossy bright green grapes with a curling brown vine tendril and one broad grape leaf"},
            {"bg": "green", "must": "bowl of mixed red-ruby and dark-purple grapes", "prompt": "a small cluster of large glossy ruby-red grapes with two loose round grapes resting right in front of the cluster"}
        ]
    },
    {
        "id": "barro", "es": "barro", "en": "mud, clay",
        "existing": "brown boot standing in a mud puddle",
        "misunderstandings": ["boot/shoe", "puddle/water", "brown color"],
        "must_show": "wet thick mud or modeling clay (without a boot)",
        "scenes": [
            {"bg": "magenta", "must": "hands molding a lump of wet brown clay", "prompt": "two cartoon hands with rolled-up blue sleeves shaping a squishy lump of wet brown clay/mud, with little mud droplets on the fingers"},
            {"bg": "magenta", "must": "muddy puddle with splashed mud splatters and pawprints", "prompt": "a thick glossy dark-brown mud puddle with chunky wet mud splashes flying upward and muddy footprints leading out of it, no boots"},
            {"bg": "magenta", "must": "wooden wheel/ball covered in thick dripping brown mud", "prompt": "a wooden wagon wheel half-sunk in thick gooey brown mud with heavy wet mud clods dripping off its rim"}
        ]
    },
    {
        "id": "norte", "es": "norte", "en": "north",
        "existing": "brass compass with red needle pointing up to N",
        "misunderstandings": ["compass", "up/above", "clock"],
        "must_show": "northward direction (top of globe/north pole or upward compass needle, no text except optional N on compass)",
        "scenes": [
            {"bg": "magenta", "must": "blue-and-green globe with bright red arrow pointing to the snowy North Pole", "prompt": "a glossy 3D Earth globe showing green continents, blue oceans, and a snowy white ice cap at the very top, with a bold glossy red arrow pointing straight at the top North Pole"},
            {"bg": "magenta", "must": "silver pocket compass with red needle pointing straight up", "prompt": "a sleek silver pocket compass tilted slightly, its bright red magnetic needle pointing straight up to the top 12-o'clock star marker, no letters"},
            {"bg": "magenta", "must": "snowy northern pine peak with bright North Star and upward red arrow", "prompt": "a tiny snowy mountain compass-rose medallion with a glowing golden star at the top point and a bold red compass triangle pointing straight upward"}
        ]
    },
    {
        "id": "colina", "es": "colina", "en": "hill",
        "existing": "single smooth green hill with one tree on top",
        "misunderstandings": ["tree", "mountain", "grass"],
        "must_show": "gentle rounded grassy hill (not steep rocky mountain, not single tree)",
        "scenes": [
            {"bg": "magenta", "must": "rolling golden-green grassy hills with a winding footpath", "prompt": "a floating diorama of two gentle smooth rounded grassy hills with a tiny sandy footpath curving over the crest, no trees"},
            {"bg": "magenta", "must": "soft green rounded hillside with tiny white sheep grazing", "prompt": "a smooth dome-shaped lush green grassy hill with three tiny white dots of grazing sheep on the gentle slope and a bright blue sky rim"}
        ]
    },
    {
        "id": "ciudad", "es": "ciudad", "en": "city",
        "existing": "isometric block of grey skyscrapers",
        "misunderstandings": ["one building/office", "grey"],
        "must_show": "bustling city skyline/streets with many buildings",
        "scenes": [
            {"bg": "magenta", "must": "colorful warm sunset city skyline with towers and avenue", "prompt": "a floating rounded diorama of a lively colorful city with varied tan, brick-red, and glass buildings, street lamps, and tiny cars on a wide avenue"},
            {"bg": "magenta", "must": "nighttime glowing city skyline with lighted windows", "prompt": "a compact curved diorama of a bright nighttime city skyline with tall towers full of warm glowing yellow windows and a tiny bridge"}
        ]
    },
    {
        "id": "amarillo", "es": "amarillo", "en": "yellow",
        "existing": "yellow paint splash",
        "misunderstandings": ["sun", "paint/splash"],
        "must_show": "dominant unmistakable bright yellow color across varied objects",
        "scenes": [
            {"bg": "magenta", "must": "bright yellow crayon with curved yellow paint stroke", "prompt": "a chunky glossy bright sunshine-yellow wax crayon leaning against a bold curved bright yellow brushstroke"},
            {"bg": "magenta", "must": "yellow paint can spilling glossy yellow paint", "prompt": "a silver metal paint can tilted on its side pouring glossy bright canary-yellow paint with a yellow-dipped brush"},
            {"bg": "magenta", "must": "yellow balloon, yellow wooden cube, yellow ribbon", "prompt": "a glossy bright yellow balloon next to a shiny yellow lacquered block and a bright yellow ribbon bow, all the exact same vivid yellow"}
        ]
    },
    {
        "id": "pez", "es": "pez", "en": "fish",
        "existing": "orange goldfish swimming right",
        "misunderstandings": ["orange color", "goldfish only"],
        "must_show": "unmistakable fish (different species, colors, directions)",
        "scenes": [
            {"bg": "magenta", "must": "blue-and-yellow striped tropical fish swimming left", "prompt": "a cheerful bright royal-blue and yellow striped tropical reef fish swimming to the left with fanned fins and two tiny clear water bubbles"},
            {"bg": "magenta", "must": "silver-green river trout fish curving playfully", "prompt": "a sleek silver-and-teal freshwater fish with speckled back and coral-orange fins curving gracefully in a gentle S-shape"}
        ]
    },
    {
        "id": "paloma", "es": "paloma", "en": "dove",
        "existing": "white dove flying with olive branch",
        "misunderstandings": ["leaf/branch", "any bird", "peace"],
        "must_show": "unmistakable white dove (soft plump body, fanned tail, gentle beak)",
        "scenes": [
            {"bg": "magenta", "must": "white dove perched peacefully on a wooden windowsill", "prompt": "a gentle plump pure-white dove perched calmly facing right on a small warm wooden twig, wings folded neatly, soft warm feathers"},
            {"bg": "magenta", "must": "two white doves fluttering gently upward", "prompt": "a graceful white dove gliding upward with wide spread soft-feathered wings and fanned tail seen from a three-quarter front angle, no branch"}
        ]
    },
    {
        "id": "estrella", "es": "estrella", "en": "star",
        "existing": "smiling yellow 5-pointed cartoon star",
        "misunderstandings": ["smiley face", "yellow"],
        "must_show": "unmistakable 5-pointed star (non-face variants too)",
        "scenes": [
            {"bg": "magenta", "must": "faceted golden 3D star without face", "prompt": "a crisp glossy five-pointed metallic gold 3D star with clean beveled facets and tiny white sparkle glints, no face"},
            {"bg": "magenta", "must": "bright shooting star with curving golden tail on a tiny dark-blue night disc", "prompt": "a glowing bright white-gold five-pointed star streaking across a small rounded deep-navy night sky medallion with a short curving golden trail"}
        ]
    },
    {
        "id": "corona", "es": "corona", "en": "crown",
        "existing": "gold crown with red and blue gems",
        "misunderstandings": ["gems/jewelry", "gold"],
        "must_show": "unmistakable royal crown",
        "scenes": [
            {"bg": "green", "must": "silver queen's tiara crown with white pearls", "prompt": "an ornate gleaming silver royal crown with five delicate pointed peaks topped with glossy white pearls and a royal-blue velvet cushion inside"},
            {"bg": "green", "must": "classic tall king's gold crown with crimson velvet cap", "prompt": "a tall regal golden king's crown with arched bands, a plush deep-red velvet inner cap, and a tiny golden orb on top"}
        ]
    },
    # --- 31-44 ---
    {
        "id": "agachate", "es": "agáchate", "en": "duck!",
        "existing": "boy ducking under a brown wooden log with yellow down arrow",
        "misunderstandings": ["log/wood", "boy", "duck (bird)"],
        "must_show": "person clearly crouching/ducking low under an overhead obstacle",
        "scenes": [
            {"bg": "magenta", "must": "girl ducking low under a flying beach ball", "prompt": "a girl with a ponytail in a green shirt crouching very low with knees bent and hands over her head as a colorful striped ball zips right over her with a small downward orange arrow"},
            {"bg": "magenta", "must": "man crouching low under a low stone archway", "prompt": "a man in a blue jacket bending low at the knees and hunching his shoulders to duck safely beneath a low grey stone doorway beam, with a small downward yellow arrow"},
            {"bg": "magenta", "must": "older child ducking under a low leafy tree branch", "prompt": "a boy in a red hoodie ducking down low on bent knees to pass under a thick horizontal leafy tree branch, with a clear downward teal arrow above his back"}
        ]
    },
    {
        "id": "gira", "es": "gira", "en": "spin! turn!",
        "existing": "boy spinning with arms out and yellow/green circular arrows",
        "misunderstandings": ["boy", "dancing", "arrows"],
        "must_show": "clear rotational spinning/turning motion around a central axis",
        "scenes": [
            {"bg": "magenta", "must": "colorful wooden spinning top twirling fast", "prompt": "a glossy red-and-yellow striped wooden spinning top spinning rapidly on its tip with crisp circular blue motion-swoosh arrows wrapping around it"},
            {"bg": "magenta", "must": "girl twirling around in a circle", "prompt": "a joyful girl in a flared orange skirt spinning around in a full pirouette with her skirt swirling outward and two glossy green circular rotation arrows around her waist"},
            {"bg": "magenta", "must": "wooden windmill pinwheel spinning with circular arrows", "prompt": "a bright multi-colored four-blade paper pinwheel on a short stick spinning rapidly with crisp curved white-and-blue circular rotation arrows around the blades"}
        ]
    },
    {
        "id": "sube", "es": "sube", "en": "go up!",
        "existing": "girl walking up stone stairs with green up arrow",
        "misunderstandings": ["stairs", "girl", "go down"],
        "must_show": "unmistakable upward climbing/ascending motion",
        "scenes": [
            {"bg": "magenta", "must": "boy climbing up a wooden ladder with green up arrow", "prompt": "a boy in a red shirt climbing upward on a sturdy wooden ladder, looking up, with a bold glossy green arrow pointing straight up beside the ladder"},
            {"bg": "magenta", "must": "hot air balloon rising upward with up arrow", "prompt": "a cheerful blue-and-yellow striped hot air balloon rising upward with a bold glossy emerald-green arrow pointing straight up beside it"},
            {"bg": "magenta", "must": "woman stepping up a steep grassy trail with upward arrow", "prompt": "a woman in an orange backpack hiking uphill from left to right along a steep grassy slope with a bold glossy green arrow pointing upward along the slope"}
        ]
    },
    {
        "id": "baja", "es": "baja", "en": "go down!",
        "existing": "boy walking down stone stairs with orange down arrow",
        "misunderstandings": ["stairs", "boy", "go up"],
        "must_show": "unmistakable downward descending motion",
        "scenes": [
            {"bg": "magenta", "must": "girl sliding down a bright playground slide with down arrow", "prompt": "a smiling girl in a blue shirt sliding downward from top-left to bottom-right on a glossy yellow playground slide with a bold glossy orange arrow pointing downward beside it"},
            {"bg": "magenta", "must": "man climbing down a wooden ladder with down arrow", "prompt": "a man in a green vest stepping carefully downward on a wooden ladder, looking down, with a bold glossy red-orange arrow pointing straight down beside the ladder"},
            {"bg": "magenta", "must": "parachute floating gently downward with down arrow", "prompt": "a bright red-and-white striped parachute carrying a small wicker basket floating straight downward with a bold glossy orange arrow pointing straight down beside it"}
        ]
    },
    {
        "id": "puente", "es": "puente", "en": "bridge",
        "existing": "stone arch bridge over small blue stream",
        "misunderstandings": ["river/stream", "stone", "road"],
        "must_show": "unmistakable bridge spanning across water/gap",
        "scenes": [
            {"bg": "magenta", "must": "red suspension bridge with tall twin towers", "prompt": "a sleek glossy bright red cable suspension bridge with two tall towers spanning across a narrow strip of dark-blue water, floating cleanly"},
            {"bg": "magenta", "must": "wooden plank footbridge with rope railings over a creek", "prompt": "a charming curved wooden plank footbridge with sturdy timber posts and railings crossing over a tiny turquoise stream"}
        ]
    },
    {
        "id": "la_niebla", "es": "la niebla", "en": "the fog",
        "existing": "dark night circle with pine trees emerging from grey mist",
        "misunderstandings": ["night", "pine trees", "clouds"],
        "must_show": "thick low ground-hugging mist/fog obscuring things",
        "scenes": [
            {"bg": "magenta", "must": "lighthouse beam cutting through thick swirling low white fog", "prompt": "a floating circular diorama of a red-and-white coastal lighthouse half-hidden in thick swirling layers of pale blue-grey fog hugging the ground"},
            {"bg": "magenta", "must": "country road disappearing into dense pale morning mist", "prompt": "a floating rounded diorama of a quiet daytime road with two wooden fence posts fading into thick pale-white layered banks of ground fog"},
            {"bg": "magenta", "must": "wooden bridge half-swallowed by thick rolling mist", "prompt": "a floating rounded diorama of a stone archway and lamppost wrapped in dense billowy silver-white fog rolling low across the ground"}
        ]
    },
    {
        "id": "la_campana", "es": "la campana", "en": "the bell",
        "existing": "golden bell with red ribbon bow",
        "misunderstandings": ["ribbon/Christmas", "gold"],
        "must_show": "unmistakable ringing bell (different settings/materials)",
        "scenes": [
            {"bg": "magenta", "must": "bronze school handbell with wooden handle ringing", "prompt": "a classic gleaming bronze school handbell with a turned dark-wood handle tilting mid-ring with two tiny curved golden sound-ring lines"},
            {"bg": "magenta", "must": "large weathered copper tower bell hanging from a wooden beam", "prompt": "a sturdy traditional copper church bell suspended from a thick dark timber beam with a braided pull-rope hanging beside it"}
        ]
    },
    {
        "id": "el_guardia", "es": "el guardia", "en": "the guard",
        "existing": "medieval knight-guard with helmet and spear by wooden door",
        "misunderstandings": ["door", "knight/armor", "spear"],
        "must_show": "unmistakable guard on watch/duty (modern & classic)",
        "scenes": [
            {"bg": "magenta", "must": "modern security guard in navy uniform and peaked cap holding a flashlight", "prompt": "a friendly modern security guard in a crisp dark-blue uniform, gold badge, and peaked cap standing at attention holding a flashlight"},
            {"bg": "magenta", "must": "royal palace guard in red coat and tall dark bearskin hat", "prompt": "a proud palace guard standing tall in a bright red ceremonial tunic with gold buttons, black belt, and tall fluffy black guard hat"}
        ]
    },
    {
        "id": "arbol", "es": "árbol", "en": "tree",
        "existing": "single green leafy oak tree",
        "misunderstandings": ["forest", "plant/bush", "green"],
        "must_show": "ONE single standalone tree with clear trunk and canopy (ruling out forest & small potted plant)",
        "scenes": [
            {"bg": "magenta", "must": "single autumn maple tree with orange-red leaves", "prompt": "one single standalone maple tree with a sturdy brown trunk, visible roots, and a full rounded canopy of bright orange and golden autumn leaves"},
            {"bg": "magenta", "must": "single tall evergreen pine tree", "prompt": "one single standalone tall evergreen pine tree with a straight brown trunk and neat layered dark-green needle branches, no snow, no other trees"},
            {"bg": "magenta", "must": "single palm tree with curved trunk and coconuts", "prompt": "one single standalone tropical palm tree with a gently curving ringed brown trunk, lush green fronds, and three brown coconuts at the crown"}
        ]
    },
    {
        "id": "bosque", "es": "bosque", "en": "forest",
        "existing": "cluster of green pine trees on mossy ground",
        "misunderstandings": ["single tree", "pine only", "hill"],
        "must_show": "DENSE MANY trees together forming woods/forest (clearly >= 7 trees)",
        "scenes": [
            {"bg": "magenta", "must": "dense autumn woods with many orange, red, and yellow trees", "prompt": "a floating rounded diorama of a dense autumn forest packed tightly with ten varied golden, amber, and russet leafy trees and a tiny winding dirt trail entering the woods"},
            {"bg": "magenta", "must": "deep lush green woodland with tall layered canopy trees", "prompt": "a floating rounded diorama of a thick lush green forest with many tall overlapping deciduous trees, mossy trunks, ferns, and dappled sunlight"},
            {"bg": "magenta", "must": "misty mountain evergreen forest of many tall fir trees", "prompt": "a floating rounded diorama of a dense forest of twelve tall blue-green fir and spruce trees clustered tightly across a gentle woodland floor"}
        ]
    },
    {
        "id": "planta", "es": "planta", "en": "plant",
        "existing": "green leafy houseplant in terracotta pot",
        "misunderstandings": ["pot", "tree", "flower"],
        "must_show": "small leafy plant/sprout (not a full tree, not a cut bouquet)",
        "scenes": [
            {"bg": "magenta", "must": "young green sprout growing from a small mound of rich brown soil", "prompt": "a fresh vibrant green baby plant sprout with four glossy heart-shaped leaves growing straight out of a small rounded mound of dark brown soil"},
            {"bg": "magenta", "must": "green potted succulent in a white ceramic planter", "prompt": "a plump rosette-shaped green succulent plant growing in a small round glazed white-and-blue ceramic planter"},
            {"bg": "magenta", "must": "leafy green fern plant in a woven basket", "prompt": "a lush small green fern plant with curving feathery fronds growing neatly out of a small woven straw basket"}
        ]
    },
    {
        "id": "pan", "es": "pan", "en": "bread",
        "existing": "sliced rectangular sandwich loaf",
        "misunderstandings": ["toast/slice", "cake"],
        "must_show": "unmistakable baked bread (baguette, round boule, Mexican bolillo)",
        "scenes": [
            {"bg": "magenta", "must": "crusty round artisan sourdough loaf with scored top", "prompt": "a warm golden-brown round rustic artisan bread loaf with crisp flour-dusted crust and diagonal scored cuts on top"},
            {"bg": "magenta", "must": "two golden crusty baguettes/bolillos side by side", "prompt": "two crisp golden-brown French baguettes with diagonal slashes resting at a slight angle, warm crusty bakery texture"}
        ]
    },
    {
        "id": "queso", "es": "queso", "en": "cheese",
        "existing": "yellow Swiss cheese wedge with holes",
        "misunderstandings": ["yellow triangle", "butter"],
        "must_show": "unmistakable cheese (different types/shapes)",
        "scenes": [
            {"bg": "magenta", "must": "red-waxed round Gouda cheese wheel with one slice cut out", "prompt": "a round wheel of creamy golden Gouda cheese with a glossy red wax rind and one neat triangular wedge cut slightly forward"},
            {"bg": "magenta", "must": "creamy white fresh cheese round on a wooden board", "prompt": "a soft snowy-white wheel of fresh Mexican queso fresco resting on a small round wooden cutting board with one wedge sliced off"}
        ]
    },
    {
        "id": "buenos_dias", "es": "buenos días", "en": "good morning",
        "existing": "girl stretching in bed with rising sun behind",
        "misunderstandings": ["bed/sleep", "sun", "girl"],
        "must_show": "cheerful morning wake-up / sunrise greeting",
        "scenes": [
            {"bg": "magenta", "must": "rooster crowing on a wooden fence at golden sunrise", "prompt": "a cheerful colorful rooster perched on a short wooden fence post crowing joyfully in front of a bright golden-orange morning sun rising over green hills"},
            {"bg": "magenta", "must": "smiling man opening curtains to a bright morning sun", "prompt": "a smiling man in light-blue pajamas pulling open bedroom curtains to reveal a bright golden rising sun and fresh morning sky outside the window"},
            {"bg": "magenta", "must": "steaming coffee mug and croissant beside a rising sun window", "prompt": "a warm smiling grandmother holding a steaming yellow morning mug on a sunny porch as a bright golden sun rises just above the horizon behind her"}
        ]
    },
    # --- 45-50: NUMBERS & AMOUNTS (draw ONE object cleanly, copy exact N times programmatically!) ---
    {
        "id": "uno", "es": "uno", "en": "one",
        "existing": "glossy blue numeral 1",
        "misunderstandings": ["blue color", "object name instead of quantity 1"],
        "must_show": "EXACTLY 1 object (1 apple, 1 sailboat, 1 rubber duck) — programmatic single-item frame",
        "count_mode": {"count": 1},
        "scenes": [
            {"bg": "green", "must": "single glossy red apple", "prompt": "one single glossy bright red apple with a short brown stem and one small green leaf, centered cleanly"},
            {"bg": "magenta", "must": "single yellow rubber duck", "prompt": "one single cute glossy bright yellow rubber duck facing right with an orange beak, centered cleanly"},
            {"bg": "magenta", "must": "single wooden sailboat", "prompt": "one single cute miniature wooden sailboat with a crisp white triangular sail and red hull, centered cleanly"}
        ]
    },
    {
        "id": "dos", "es": "dos", "en": "two",
        "existing": "glossy orange numeral 2",
        "misunderstandings": ["orange color", "object name instead of quantity 2"],
        "must_show": "EXACTLY 2 identical objects copied from 1 clean painting (2 pears, 2 red mittens, 2 blue mugs)",
        "count_mode": {"count": 2},
        "scenes": [
            {"bg": "magenta", "must": "single glossy green pear (to be copied x2)", "prompt": "one single plump glossy bright green pear with a short brown stem and tiny leaf, centered cleanly"},
            {"bg": "green", "must": "single red winter mitten (to be copied x2)", "prompt": "one single cozy knitted bright red winter mitten with a fluffy white cuff, centered cleanly"},
            {"bg": "magenta", "must": "single sky-blue ceramic mug (to be copied x2)", "prompt": "one single glossy sky-blue ceramic coffee mug with a rounded handle, centered cleanly"}
        ]
    },
    {
        "id": "tres", "es": "tres", "en": "three",
        "existing": "glossy green numeral 3",
        "misunderstandings": ["green color", "object name instead of quantity 3"],
        "must_show": "EXACTLY 3 identical objects copied from 1 clean painting (3 oranges, 3 acorns, 3 paper boats)",
        "count_mode": {"count": 3},
        "scenes": [
            {"bg": "magenta", "must": "single bright orange fruit (to be copied x3)", "prompt": "one single round glossy bright tangerine orange fruit with a tiny green stem leaf, centered cleanly"},
            {"bg": "magenta", "must": "single brown acorn (to be copied x3)", "prompt": "one single cute glossy brown oak acorn with a textured tan cap and short stem, centered cleanly"},
            {"bg": "magenta", "must": "single blue toy car (to be copied x3)", "prompt": "one single cute rounded glossy blue toy car seen from the side, centered cleanly"}
        ]
    },
    {
        "id": "cinco", "es": "cinco", "en": "five",
        "existing": "glossy yellow numeral 5",
        "misunderstandings": ["yellow color", "4 or 6 (miscount)"],
        "must_show": "EXACTLY 5 identical objects copied from 1 clean painting (5 strawberries, 5 gold coins, 5 cupcakes)",
        "count_mode": {"count": 5},
        "scenes": [
            {"bg": "green", "must": "single bright red strawberry (to be copied x5)", "prompt": "one single plump glossy bright red strawberry with golden seeds and a neat green leafy crown, centered cleanly"},
            {"bg": "magenta", "must": "single shiny gold coin (to be copied x5)", "prompt": "one single gleaming round gold coin embossed with a crisp star in the center, centered cleanly"},
            {"bg": "magenta", "must": "single yellow sunflower blossom (to be copied x5)", "prompt": "one single bright yellow sunflower head with a warm brown center, centered cleanly"}
        ]
    },
    {
        "id": "doce", "es": "doce", "en": "twelve",
        "existing": "glossy orange numeral 12",
        "misunderstandings": ["10 or 11 (miscount)", "egg only"],
        "must_show": "EXACTLY 12 identical objects arranged in a crisp 4x3 grid copied from 1 clean painting (12 brown eggs, 12 blue marbles, 12 golden stars)",
        "count_mode": {"count": 12},
        "scenes": [
            {"bg": "magenta", "must": "single speckled farm egg (to be copied x12 in 4x3)", "prompt": "one single smooth warm cream-brown farm egg upright with soft studio lighting, centered cleanly"},
            {"bg": "magenta", "must": "single glossy turquoise glass marble (to be copied x12 in 4x3)", "prompt": "one single shiny translucent turquoise-blue glass marble sphere with a white swirl inside, centered cleanly"},
            {"bg": "magenta", "must": "single shiny golden star (to be copied x12 in 4x3)", "prompt": "one single crisp five-pointed glossy golden star with clean beveled edges, no face, centered cleanly"}
        ]
    },
    {
        "id": "doble", "es": "doble", "en": "double",
        "existing": "1 ice cream scoop vs 2 ice cream scoops",
        "misunderstandings": ["ice cream", "two (instead of 1 -> 2 doubling)"],
        "must_show": "EXACT 1 object on the left | vertical divider | EXACT 2 copies of the same object on the right (apples, coins, keys)",
        "count_mode": {"mode": "double"},
        "scenes": [
            {"bg": "green", "must": "single red gift box (for 1 | 2 double layout)", "prompt": "one single glossy red wrapped gift box tied with a crisp golden ribbon bow, centered cleanly"},
            {"bg": "magenta", "must": "single brass key (for 1 | 2 double layout)", "prompt": "one single ornate glossy golden brass skeleton key standing upright, centered cleanly"},
            {"bg": "magenta", "must": "single green emerald gem (for 1 | 2 double layout)", "prompt": "one single faceted glowing emerald-green diamond gemstone, centered cleanly"}
        ]
    }
]

# Verify counts and group into sheets of 6 matching background color (magenta vs green)
magenta_items = []
green_items = []
for w in SPEC:
    for v_idx, sc in enumerate(w["scenes"], start=1):
        entry = {
            "word_id": w["id"],
            "es": w["es"],
            "en": w["en"],
            "variant": v_idx,
            "bg": sc["bg"],
            "must": sc["must"],
            "prompt": sc["prompt"],
            "count_mode": w.get("count_mode")
        }
        if sc["bg"] == "green":
            green_items.append(entry)
        else:
            magenta_items.append(entry)

print(f"Total words: {len(SPEC)}")
print(f"Total new scenes: {len(magenta_items) + len(green_items)} (magenta={len(magenta_items)}, green={len(green_items)})")

# Pack into sheets of 6 (pad last green sheet with magenta->green or keep exact multiples of 6)
# Wait: green_items count? Let's print and adjust if needed.
sheets = []
for prefix, items in [("m", magenta_items), ("g", green_items)]:
    for i in range(0, len(items), 6):
        chunk = items[i:i+6]
        sheets.append({
            "sheet_id": f"p50_{prefix}{len([s for s in sheets if s['bg']==chunk[0]['bg']])+1:02d}",
            "bg": chunk[0]["bg"],
            "items": chunk
        })

print(f"Total sheets: {len(sheets)}")
for s in sheets:
    print(f"  {s['sheet_id']} ({s['bg']}, {len(s['items'])} cells): {[x['word_id']+':v'+str(x['variant']) for x in s['items']]}")

os.makedirs("scripts/pics", exist_ok=True)
with open("scripts/pics/variants_pilot50.json", "w", encoding="utf8") as f:
    json.dump({"words": SPEC, "sheets": sheets}, f, ensure_ascii=False, indent=2)
print("Wrote scripts/pics/variants_pilot50.json")
