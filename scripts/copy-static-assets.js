import { cpSync, copyFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const output = resolve(root, "dist");

for (const directory of ["images", "videos"]) {
    const source = resolve(root, directory);
    if (existsSync(source)) {
        cpSync(source, resolve(output, directory), { recursive: true });
    }
}

for (const file of ["scroll-road.js", "balatro-background.js"]) {
    const source = resolve(root, file);
    if (existsSync(source)) {
        mkdirSync(output, { recursive: true });
        copyFileSync(source, resolve(output, file));
    }
}
