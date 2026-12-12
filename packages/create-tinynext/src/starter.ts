import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import tinynext from "../../tinynext/package.json" with { type: "json" };

/** What installs and builds make, which git and a new site leave out. */
export const IGNORED = [
  "node_modules/",
  "dist/",
  ".tinynext/",
  ".cloudflare/",
  ".env*",
  ".DS_Store",
];

/** A starter's folder: beside dist/ in the package, at the root in the repository. */
export const starterDir = (name: string) => {
  const packed = fileURLToPath(new URL(`../starters/${name}`, import.meta.url));
  return fs.existsSync(packed)
    ? packed
    : fileURLToPath(new URL(`../../../starters/${name}`, import.meta.url));
};

/** Copies the starter's files into `dir`, without what installs and builds made in the repository. */
export const copyStarter = (name: string, dir: string) => {
  const kept = (file: string) => !IGNORED.includes(`${path.basename(file)}/`);
  fs.cpSync(starterDir(name), dir, { recursive: true, filter: kept });
};

/**
 * What a site gets the very version of: this tinynext, and the Vite+ it's built with, whose Vite
 * goes with it. The starters give the rest as major versions, so a new site gets their newest.
 */
export const setVersions = (site: {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}) => {
  (site.dependencies ??= {}).tinynext = `^${tinynext.version}`;
  const dev = (site.devDependencies ??= {});
  dev["vite-plus"] = tinynext.devDependencies["vite-plus"];
  dev.vite = tinynext.devDependencies.vite;
};
