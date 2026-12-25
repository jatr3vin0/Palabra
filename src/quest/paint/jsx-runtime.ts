/**
 * NO PHONE EMOJI ON THE APP'S PAGES EITHER. A page that starts with `@jsxImportSource ~/quest/paint` shows our own small painting (emo.ts) wherever its text has an emoji:
 * menus, buttons, results, the album. Nobody has to think of it: writing "❤️ 3" is enough. The emoji itself stays in the text (size 0), for screen readers and tests.
 */
import { createElement, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { Fragment, jsx as one, jsxs as many } from "react/jsx-runtime";
import { emoBits, emoReady, emoStyle, onEmo } from "../emo";
export { Fragment };
export type { JSX } from "react";

const no = () => false;
function Emo({ n, e }: { n: number; e: string }) {
  const ok = useSyncExternalStore(onEmo, emoReady, no);
  return ok ? createElement("span", { style: emoStyle(n) as CSSProperties }, createElement("span", { style: { fontSize: 0 } }, e)) : e;
}
function paint(ch: ReactNode): ReactNode {
  if (typeof ch !== "string") return ch;
  const list = emoBits(ch);
  return list ? createElement(Fragment, null, ...list.map((b) => (typeof b === "string" ? b : createElement(Emo, b)))) : ch;
}
const plain = new Set<unknown>(["option", "textarea", "title", "style", "script"]);
type Props = { children?: ReactNode };
const text = (type: unknown) => (typeof type === "string" && !plain.has(type)) || type === Fragment;
export const jsx = ((type: never, props: Props, key?: string) => one(type, typeof props.children === "string" && text(type) ? { ...props, children: paint(props.children) } : props, key)) as typeof one;
export const jsxs = ((type: never, props: Props, key?: string) => many(type, Array.isArray(props.children) && text(type) ? { ...props, children: props.children.map(paint) } : props, key)) as typeof many;
