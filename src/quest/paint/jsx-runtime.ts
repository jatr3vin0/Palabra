/**
 * NO PHONE EMOJI ON THE APP'S PAGES EITHER. A page that starts with `@jsxImportSource ~/quest/paint` shows our own small painting (emo.ts) wherever its text has an emoji:
 * The same for the ENGLISH: a text that ui-en.ts knows gets its meaning under it by itself.
 * menus, buttons, results, the album. Nobody has to think of it: writing "❤️ 3" is enough. The emoji itself stays in the text (size 0), for screen readers and tests.
 */
import { createElement, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { Fragment, jsx as one, jsxs as many } from "react/jsx-runtime";
import { emoBits, emoReady, emoStyle, onEmo } from "../emo";
import { displayName } from "../labels";
import { S } from "../store";
import { uiEn } from "../ui-en";
export { Fragment };
export type { JSX } from "react";

const no = () => false;
/** ▶ ◀ ↔ and the like are plain letters here; an iPhone would turn them into blue phone buttons. */
const SIGN = /([\u25B6\u25C0\u2194-\u2199\u21A9\u21AA\u2714\u2716\u2934\u2935])(?![\uFE0E\uFE0F])/, SIGNS = new RegExp(SIGN.source, "g");
function Emo({ n, e }: { n: number; e: string }) {
  const ok = useSyncExternalStore(onEmo, emoReady, no);
  return ok ? createElement("span", { style: emoStyle(n) as CSSProperties }, createElement("span", { style: { fontSize: 0 } }, e)) : e;
}
/** A text of the app with its English under it, while the player still wants help in English. */
const BOTH: CSSProperties = { display: "inline-flex", flexDirection: "column", verticalAlign: "middle", lineHeight: 1.08, textAlign: "inherit", maxWidth: "100%" }, SMALL: CSSProperties = { fontSize: "max(.66em, 17px)", fontWeight: 600, opacity: 0.78, letterSpacing: 0 };
function both(t: string, en: string): ReactNode { return createElement("span", { style: BOTH }, createElement("span", null, paint(t, false)), createElement("span", { "data-en": "", style: SMALL }, en)); }
function paint(ch: ReactNode, help = true): ReactNode {
  if (Array.isArray(ch)) return ch.some((c) => typeof c === "string" && (emoBits(c) || uiEn(c))) ? ch.map((c, i) => (typeof c === "string" ? createElement(Fragment, { key: `t${i}` }, paint(c, help)) : c)) : ch; // handed on through a component: <Pill>🪙 {n}</Pill>
  if (typeof ch !== "string") return ch;
  if (help && S().immersion < 2) { const en = uiEn(ch); if (en) return both(ch, en); }
  const displayed = displayName(ch);
  const list = emoBits(displayed);
  if (!list && SIGN.test(displayed)) return displayed.replace(SIGNS, "$1\uFE0E");
  return list ? createElement(Fragment, null, ...list.map((b) => (typeof b === "string" ? b.replace(SIGNS, "$1\uFE0E") : createElement(Emo, b)))) : displayed;
}
const plain = new Set<unknown>(["option", "textarea", "title", "style", "script"]);
type Props = { children?: ReactNode; /** a word that has its own English beside it: no second one */ "data-own"?: unknown };
const text = (type: unknown) => (typeof type === "string" && !plain.has(type)) || type === Fragment;
export const jsx = ((type: never, props: Props, key?: string) => one(type, (typeof props.children === "string" || Array.isArray(props.children)) && text(type) ? { ...props, children: paint(props.children, props["data-own"] === undefined) } : props, key)) as typeof one;
export const jsxs = ((type: never, props: Props, key?: string) => many(type, Array.isArray(props.children) && text(type) ? { ...props, children: props.children.map((c) => paint(c, props["data-own"] === undefined)) } : props, key)) as typeof many;
