import dimensions from "./data/hero-sheets.json";

const sheets: Record<string, (number | string)[]> = dimensions;
export function heroSource(path: string) {
  const base = (window as unknown as { __HERO_BASE?: string }).__HERO_BASE || "/hero/";
  return base + path + (sheets[path] ? "?v=" + sheets[path][2] : "");
}

// Whole paintings need no crop. Never use yesterday's layout for a pose or armor layer.
export function heroImage(path: string): Promise<HTMLImageElement | null> {
  const size = sheets[path], src = heroSource(path);
  return new Promise(resolve => {
    function load(retry: boolean) {
      const im = new Image();
      const fail = () => size && !retry ? load(true) : resolve(null);
      im.onload = () => !size || (im.naturalWidth === size[0] && im.naturalHeight === size[1]) ? resolve(im) : fail();
      im.onerror = fail;
      im.src = src + (retry ? "&retry=" + Date.now() : "");
    }
    load(false);
  });
}
