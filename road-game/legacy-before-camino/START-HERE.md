# El Camino | Character and armor edition

Open **El-Camino-Design.pdf** for the illustrated guide and the 40 stretch pages. Use the PDF bookmarks to move between the eight worlds. The text sources are MASTER-PROMPT.md, STRETCH-DESIGNS.md and ARMOR.md.

## Play the standalone build

- Open **Palabra-Aventura.html** in a browser. Choose stretch 12 and finish it, then select **Siguiente tramo** to cross into the white robe. For an immediate preview choose stretch 13.
- **Sin casco** keeps the robe bareheaded. Try **Casco 1** and **Casco 8** in the start or pause menu. Only the artwork changes. Every route works with no equipment.
- **Cascos.html** is the separate fit test. Cycle helmets with H or the Casco button. Use ⇄ to switch views. The front pose appears in the menu.
- Move with the arrows, use Space for a jump or double jump, and press Down to interact. Tap the spoken word to hear it again. Pause with Escape.

## Files for the developer

- REDESIGN-WORD-CHOICES.csv contains all 976 decisions with outcomes. STRINGS.json holds the voice catalogue.
- helmet-assets contains the eight original PNGs and six runtime WebPs. See design-art/Asset-guide.md for their roles. design-art/Host-armor-notes.md preserves the supplied Armory reference.
- Use Node 24. From this directory run `npm run build`, `node helmet-demo.mjs` and `node tests/aventura.mjs`. The finished HTML files include their own assets. The unbundled aventura.html is a development template.
- See README.md for controls and earlier prototype notes. Use the bundled campaign for the current character. The host integration and remaining armor effects are future work.
