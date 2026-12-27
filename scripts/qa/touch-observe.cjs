// Observe calls, painted positions and actual answers. No input or clock changes.
const watchLabels = () => {
  // Watch actual wagon lettering before the engine binds its text writer.
  // A rotated stage can crop the board, so never assume a fixed 720:1000 map.
  window.paintedLabels = new Map();
  const write = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (word, x, y) {
    const b = this.canvas.getBoundingClientRect();
    if (this.canvas.isConnected && b.width > 300) {
      const pt = this.getTransform().transformPoint({ x, y });
      paintedLabels.set(word, [
        b.left + (b.width * pt.x) / this.canvas.width,
        b.top + (b.height * pt.y) / this.canvas.height,
      ]);
    }
    return write.apply(this, arguments);
  };
};
const observe = ({ id, level, gender, armor }) => {
  const q = __quest,
    s0 = q.save();
  s0.gender = gender;
  if (armor)
    s0.gear = Object.fromEntries(
      ["belt", "shoes", "breastplate", "shield", "helmet", "sword"].map((k) => [
        k,
        8,
      ]),
    );
  s0.stage = 2;
  for (let i = 0; i < 3; i++) q.learn(i);
  q.closeAll();
  window.W = { ans: [], pos: {}, t: null };
  const e = q.engine;
  let s = e.session;
  Object.defineProperty(e, "session", {
    configurable: true,
    get: () => s,
    set(n) {
      s = n;
      if (!n) return;
      const r = n.round,
        i = n.item,
        a = n.answer,
        voice = n.say;
      n.say = function (line) {
        if (id === "conecta" && W.cards) {
          const word = W.cards.find((w) => w.es === line);
          if (word) W.t = word.id;
        }
        if (id === "simon" && W.cards) {
          const card = W.cards.find((w) => w.es === line);
          if (card) W.sequence.push(card.id);
        }
        return voice.apply(this, arguments);
      };
      // One market wave announces several parcels. The coach replaces
      // say during setup. Follow subsequent calls as phone-check does.
      if (
        id === "crucigrama" ||
        id === "bandejas" ||
        id === "frases" ||
        id === "ahorcado" ||
        id === "adivina"
      ) {
        let dispatch = n.say;
        Object.defineProperty(n, "say", {
          configurable: true,
          get() {
            return dispatch;
          },
          set(fn) {
            dispatch = function (line) {
              if (
                id === "crucigrama" ||
                id === "frases" ||
                id === "ahorcado" ||
                id === "adivina"
              )
                W.sentence = line;
              const parcel = W.cards?.find((w) => w.es === line);
              if (parcel) W.t = parcel.id;
              return fn.apply(this, arguments);
            };
          },
        });
      }
      n.round = function () {
        const z = r.apply(this, arguments);
        W.cards = z.options;
        W.sequence = [];
        W.index = 0;
        W.t = z.target.id;
        W.opts = z.options.map((o) => o.id);
        W.pos = {};
        return z;
      };
      n.answer = function (ok) {
        W.ans.push(ok);
        if (ok && (id === "conecta" || id === "bandejas")) W.t = null;
        if (ok) W.index++;
        return a.apply(this, arguments);
      };
      n.item = function (g, w, m, x, y) {
        const v = i.apply(this, arguments),
          c = g.canvas;
        if (c && c.isConnected && !(id === "conecta" && m === "p2w")) {
          const k = g.getTransform(),
            bb = c.getBoundingClientRect();
          if (id === "crucigrama" || id === "adivina" || id === "deletrea")
            W.board = [
              bb.left + (k.e * bb.width) / c.width,
              bb.top + (k.f * bb.height) / c.height,
              (k.a * bb.width) / c.width,
              (k.d * bb.height) / c.height,
            ];
          W.pos[w.id] = {
            x: bb.left + ((k.a * x + k.c * y + k.e) * bb.width) / c.width,
            y: bb.top + ((k.b * x + k.d * y + k.f) * bb.height) / c.height,
            at: performance.now(),
          };
        }
        return v;
      };
    },
  });
  if (id === "aventura")
    q.pickLevel(Math.floor((level - 1) / 4), (level - 1) % 4);
  else q.play(id, undefined, undefined, level);
  if (id === "columnas") W.hp = q.session().lives;
  if (q.session().level !== level) throw Error("Wrong level");
};
module.exports = { watchLabels, observe };
