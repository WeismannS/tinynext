import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { hasDirective } from "@vitejs/plugin-rsc/transforms";
import { parseSync } from "vite";

export const hash = (text: string | Uint8Array) =>
  crypto.createHash("sha256").update(text).digest("hex").slice(0, 8);

const INLINE = /(?:^|[{;])\s*(["'])use server\1/m;
const CODE = /\.([jt]sx?|mdx)$/;
// placeholder="blur" however it's written, and not CSS's blur or an element's blur().
const BLUR = /(["'`])blur\1|\bblurDataURL\b/;

/** MDX's imports and exports: its blocks that start with them. */
const esmOf = (text: string) =>
  text
    .split(/\n\s*\n/)
    .filter((block) => /^(import|export)\s/.test(block))
    .join("\n");

/** Vite's parser, which reads JSX in .js files too. */
const parse = (file: string, code: string) => parseSync(file.replace(/\.js$/, ".jsx"), code);

/** What a file starts with. */
export const directiveOf = (file: string, code = fs.readFileSync(file, "utf8")) =>
  directiveIn(parse(file, code));

function directiveIn({ program }: ReturnType<typeof parse>) {
  const body = program.body as Parameters<typeof hasDirective>[0];
  if (hasDirective(body, "use client")) return "client";
  if (hasDirective(body, "use server")) return "server";
  return undefined;
}

export interface Sources {
  /** Files that start with "use client", from the root. */
  client: string[];
  /** Files that start with "use server". */
  server: string[];
  /** Those that may have "use server" in a function. */
  inline: string[];
  /** What those without a directive import that isn't a path, with the names that can be components. */
  packages: [source: string, names: string[]][];
  /** Whether its code has blurred images. */
  blurs: boolean;
}

/** Looks through the project's own files for directives. */
export function scanSources(root: string, skip: string[]): Sources {
  const sources: Sources = { client: [], server: [], inline: [], packages: [], blurs: false };
  const packages = new Map<string, Set<string>>();
  const skipped = new Set(skip.map((dir) => path.resolve(root, dir)));
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!/^(\.|node_modules$)/.test(entry.name) && !skipped.has(file)) walk(file);
      } else if (CODE.test(entry.name) && !entry.name.endsWith(".d.ts")) {
        const code = fs.readFileSync(file, "utf8");
        // Text may have a directive in an example, and only its blocks of imports are code.
        const isText = file.endsWith(".mdx");
        const parsed = parse(isText ? "text.tsx" : file, isText ? esmOf(code) : code);
        const kind = isText ? undefined : directiveIn(parsed);
        const name = path.relative(root, file).split(path.sep).join("/");
        if (kind === "client") sources.client.push(name);
        else if (kind === "server") sources.server.push(name);
        else if (!isText && INLINE.test(code)) sources.inline.push(name);
        if (!kind) {
          const { staticImports, staticExports } = parsed.module;
          const named = [
            ...staticImports.flatMap(({ moduleRequest, entries }) =>
              entries.map((one) => [moduleRequest.value, one] as const),
            ),
            ...staticExports.flatMap(({ entries }) =>
              entries.flatMap((one) =>
                one.moduleRequest ? [[one.moduleRequest.value, one] as const] : [],
              ),
            ),
          ];
          for (const [from, { importName, isType }] of named) {
            if (isType || !/^[\w@]/.test(from)) continue;
            const names = packages.get(from) ?? new Set();
            packages.set(from, names);
            const exported = importName.kind === "Default" ? "default" : (importName.name ?? "*");
            if (exported === "default" || exported === "*" || /^[A-Z]/.test(exported))
              names.add(exported);
          }
        }
        sources.blurs ||= BLUR.test(code);
      }
    }
  };
  walk(root);
  sources.packages = [...packages].map(([from, names]) => [from, [...names]]);
  return sources;
}
