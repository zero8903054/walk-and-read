// Build a single file with the same routes and controls. Maps and external navigation need a network.
const fs = require("node:fs");
const path = require("node:path");
const snapshot = require("./inputs");
const before = snapshot();
const root = path.resolve(__dirname, "../web");
const output = process.argv[2] === "--check" ? null : path.resolve(process.argv[2] || "WalkRead.html");
const read = name => fs.readFileSync(path.join(root, name), "utf8");
const image = (name, type) => "data:image/" + type + ";base64," + fs.readFileSync(path.join(root, name)).toString("base64");
const pack = {icons: {}, data: {"assets/japan-map.svg": read("assets/japan-map.svg")}};
for (const file of fs.readdirSync(path.join(root, "assets/icons")).sort()) {
  if (file.endsWith(".png")) pack.icons[file.slice(0, -4)] = image("assets/icons/" + file, "png");
}
for (const name of fs.readdirSync(path.join(root, "data")).sort()) {
  if (name.endsWith(".json")) pack.data["data/" + name] = JSON.parse(read("data/" + name));
}
const cfg = pack.data["data/config.json"];
cfg.app.defaultBannerPath = image(cfg.app.defaultBannerPath, "jpeg");
const embedded = JSON.stringify(pack).replace(/</g, "\\u003c");
const html = read("index.html")
  .replace(/<link rel="stylesheet" href="([^"?]+)(?:\?[^"]*)?" \/>/g, (_, name) => "<style>\n" + read(name) + "</style>")
  .replace(/<script src="([^"?]+)(?:\?[^"]*)?"><\/script>/g, (_, name) => "<script>\n" + read(name).replace(/<\/script/gi, "<\\/script") + "</script>")
  .replace(/src="assets\/icons\/([\w-]+)\.png"/g, (_, key) => 'src="' + pack.icons[key] + '"')
  .replace("</head>", () => "<script>window.WALK_PACK=" + embedded + ";</script>\n</head>");
const bytes = Buffer.byteLength(html);
if (bytes > 3500000) throw Error("Preview exceeds 3,500,000 bytes: " + bytes);
require("./verify")(html, before);
if (output) {
  const draft = output + "." + process.pid + ".tmp";
  try {
    fs.writeFileSync(draft, html, {flag: "wx"});
    fs.renameSync(draft, output);
    console.log(output, bytes + " bytes");
  } finally {
    fs.rmSync(draft, {force:true});
  }
}
