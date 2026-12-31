import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const outDir = process.argv[2] ?? "/tmp/opencode/studio_esm";
fs.mkdirSync(outDir, { recursive: true });

const entries = [
  ["src/lib/three/textures.ts", "textures.js"],
  ["src/lib/three/models.ts", "models.js"],
  ["src/lib/three/specModels.ts", "specModels.js"],
  ["src/lib/three/movesChoreo.ts", "movesChoreo.js"],
  ["scripts/studio/scenes.ts", "scenes.js"],
];

for (const [src, dest] of entries) {
  const code = fs.readFileSync(src, "utf8");
  const result = ts.transpileModule(code, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
    },
    fileName: src,
  });
  // Flatten relative module graph into outDir and add explicit .js extensions for browser ESM
  const rewritten = result.outputText.replace(
    /(from\s+["']|import\s*\(\s*["'])([^"']+)(["'])/g,
    (_m, pre, spec, post) => {
      if (spec.startsWith(".")) {
        const base = spec.replace(/^(?:\.\.\/)+/, "").replace(/^(?:\.\/)/, "");
        const name = base.split("/").pop();
        const withExt = name.endsWith(".js") ? name : `${name}.js`;
        return `${pre}./${withExt}${post}`;
      }
      return `${pre}${spec}${post}`;
    },
  );
  fs.writeFileSync(path.join(outDir, dest), rewritten);
}

console.log(`Transpiled ${entries.length} studio modules to ${outDir}`);
