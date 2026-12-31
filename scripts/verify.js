// Test a fresh, private candidate. A failing test must never replace a working preview.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const root = path.resolve(__dirname, "..");

module.exports = function verify(html, before) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "walk-check-"));
  try {
    const file = path.join(dir, "WalkRead.html");
    fs.writeFileSync(file, html);
    const tests = fs.readdirSync(path.join(root, "tests"))
      .filter(name => /^verify_.*\.js$/.test(name)).sort();
    const required = ["verify_modern_ui.js", "verify_continuity.js", "verify_site.js"];
    if (fs.existsSync(path.join(root, "web/js/reader.js"))) required.push("verify_reader.js");
    if (fs.existsSync(path.join(root, "web/js/kaga-stories.js"))) required.push("verify_stories.js", "verify_journey.js");
    for (const name of required) {
      if (!tests.includes(name)) throw Error("Missing required test: " + name);
    }
    const failures = [];
    for (const test of tests) {
      console.log("\n▶ " + test);
      const result = spawnSync(process.execPath, [path.join("tests", test), file], {
        cwd: root, stdio: "inherit", timeout: 90000, killSignal: "SIGKILL"
      });
      if (result.error) console.error(result.error.message);
      if (result.status !== 0) failures.push(test);
    }
    if (failures.length) throw Error("Failed: " + failures.join(", "));
    if (before !== require("./inputs")()) throw Error("Project changed during tests. Retest the latest files.");
    console.log("\nPASS · " + tests.length + " suites · " + Buffer.byteLength(html) + " bytes");
  } finally {
    fs.rmSync(dir, {recursive:true, force:true});
  }
};
