import { jsx, jsxs } from "./jsx-runtime";
export { Fragment } from "./jsx-runtime";
export type { JSX } from "react";
/** The same for the development server (it calls one function for both). */
export const jsxDEV = (type: never, props: never, key: string | undefined, many: boolean) => (many ? jsxs : jsx)(type, props, key);
