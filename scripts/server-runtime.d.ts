// Static quest builds have no SSR output or Bun type dependency. Describe
// just the runtime APIs consumed by the two distribution entry points.
declare module "*/dist/server/server.js" {
  const handler: { fetch(request: Request): Response | Promise<Response> };
  export default handler;
}
interface ImportMeta { readonly dir: string }
declare namespace Bun {
  interface ShellCommand extends PromiseLike<{exitCode: number}> {
    quiet(): ShellCommand;
    nothrow(): ShellCommand;
  }
  function $(parts: TemplateStringsArray, ...values: string[]): ShellCommand;
  function serve(options: {
    port: number;
    hostname: string;
    idleTimeout: number;
    fetch(request: Request): Response | Promise<Response>;
  }): { stop(closeActiveConnections?: boolean): void };
  function sleep(milliseconds: number): Promise<void>;
  function file(path: string): Blob & { exists(): Promise<boolean> };
}
