import fs from "node:fs";
import path from "node:path";

import type { Site } from "./ask.ts";
import { managerFiles, script } from "./manager.ts";
import { copyStarter, IGNORED, setVersions } from "./starter.ts";

const edit = (file: string, change: (text: string) => string) =>
  fs.writeFileSync(file, change(fs.readFileSync(file, "utf8")));

/** The site's name, its versions, and Tailwind if it's kept. */
const setPackage = (dir: string, name: string, tailwind: boolean) =>
  edit(path.join(dir, "package.json"), (text) => {
    const site = JSON.parse(text);
    site.name = name;
    setVersions(site);
    if (!tailwind) {
      delete site.devDependencies.tailwindcss;
      delete site.devDependencies["@tailwindcss/vite"];
    }
    return `${JSON.stringify(site, null, 2)}\n`;
  });

/** The starter without Tailwind: its plugin, and the pages from no-tailwind, as create-next-app has them. */
const dropTailwind = (dir: string) => {
  edit(path.join(dir, "vite.config.ts"), (text) =>
    text
      .replace('import tailwindcss from "@tailwindcss/vite";\n', "")
      .replace("tailwindcss(), ", ""),
  );
  copyStarter("no-tailwind", dir);
};

/** The Worker's name, which is "site" in the starter. */
const setWorkerName = (dir: string, name: string) =>
  edit(path.join(dir, "cloudflare.config.ts"), (text) =>
    text.replace('"site"', JSON.stringify(name)),
  );

/** The commands in AGENTS.md, for the package manager it was made with. */
export const commands = (text: string) =>
  text.replaceAll(/`npm run (\w+)`/g, (_, name: string) => `\`${script(name)}\``);

const setCommands = (dir: string) => edit(path.join(dir, "AGENTS.md"), commands);

/** npm leaves .gitignore files out of packages, so it's written here. */
const writeGitignore = (dir: string) =>
  fs.writeFileSync(path.join(dir, ".gitignore"), `${IGNORED.join("\n")}\n`);

const writeManagerFiles = (dir: string, workers: boolean) => {
  for (const [file, text] of Object.entries(managerFiles(workers)))
    fs.writeFileSync(path.join(dir, file), text);
};

/** Makes the site in `dir` from the static or Workers starter. */
export const makeSite = ({ dir, name, workers, tailwind }: Site) => {
  copyStarter(workers ? "workers" : "static", dir);
  setPackage(dir, name, tailwind);
  if (!tailwind) dropTailwind(dir);
  if (workers) setWorkerName(dir, name);
  setCommands(dir);
  writeGitignore(dir);
  writeManagerFiles(dir, workers);
};
