const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const inputs = ["web", "scripts", "tests", ".github/workflows", "package.json", "package-lock.json"];
function signature(name) {
  const file = path.join(root, name);
  try {
    const stat = fs.lstatSync(file, {bigint:true});
    if (!stat.isDirectory()) return [name, String(stat.mtimeNs), String(stat.ino), String(stat.size)];
    return fs.readdirSync(file).filter(item=>item!==".DS_Store").sort().map(item=>signature(path.join(name,item)));
  } catch (err) {
    if (err.code === "ENOENT") return [name, "missing"];
    throw err;
  }
}

module.exports = () => JSON.stringify(inputs.map(signature));
