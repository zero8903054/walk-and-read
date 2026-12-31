// Optional rebuild after changing utility classes. The browser only needs the checked-in CSS.
// npm install --no-save tailwindcss@4.2.2 @tailwindcss/oxide@4.2.2 lightningcss@1.32.0
const fs = require("node:fs");
const path = require("node:path");
const { Scanner } = require("@tailwindcss/oxide");
const { compile } = require("tailwindcss");
const { transform } = require("lightningcss");

async function build() {
  const base = path.resolve(__dirname, "../web");
  const scanner = new Scanner({sources: [{base, pattern: "**/*.{html,svg,js,json}", negated: false}]});
  const source = require.resolve("tailwindcss/index.css");
  const compiler = await compile(fs.readFileSync(source, "utf8"));
  const css = compiler.build(scanner.scan());
  const result = transform({ filename: "utilities.css", code: Buffer.from(css), minify: true,
    targets: { safari: 16 << 16 | 4 << 8, chrome: 111 << 16 } });
  const license = fs.readFileSync(path.join(path.dirname(source), "LICENSE"), "utf8");
  fs.writeFileSync(path.join(base, "css/utilities.css"), "/*!\n" + license + "*/\n" + result.code + "\n");
}
build().catch(e => { console.error(e); process.exitCode = 1; });
