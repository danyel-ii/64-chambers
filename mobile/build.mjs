import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const result = await build({
  entryPoints: ["src/index.tsx"],
  bundle: true,
  loader: { ".jpg": "dataurl" },
  minify: true,
  write: false,
  target: "chrome96",
  define: { "process.env.NODE_ENV": '"production"' },
});
const { app } = JSON.parse(readFileSync("../shared/i18n/en.json", "utf8"));
const css = readFileSync("src/paper.css", "utf8");
const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'"><title>${app}</title><style>${css}</style></head><body><div id="root"></div><script>${result.outputFiles[0].text.replaceAll("</script", "<\\/script")}</script></body></html>`;
mkdirSync("dist", { recursive: true });
writeFileSync("dist/index.html", html);
writeFileSync("generated.json", JSON.stringify(html));
