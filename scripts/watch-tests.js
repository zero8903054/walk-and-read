// Handle editor renames, bursts of saves, and edits during a slow test without overlapping runs.
const { spawn } = require("node:child_process");
const root = require("node:path").resolve(__dirname, "..");
const snapshot = require("./inputs");

let seen, pending, child;
function poll() {
  const next = snapshot();
  if (next !== seen) {
    seen = next;
    pending = Date.now() + 800;
  }
  if (child || !pending || Date.now() < pending) return;
  pending = null;
  console.log(new Date().toISOString(), "Checking update...");
  child = spawn(process.execPath, ["scripts/preview.js","--check"], {cwd:root,stdio:"inherit"});
  child.on("error", err=>console.error(err.message));
  child.on("close", code=>{
    child = null;
    console.log(code===0 ? "Passed. Watching for changes." : "Failed. Will retest on the next edit.");
  });
}
console.log("Watching walk-and-read. Use Ctrl+C to stop.");
poll();
const timer = setInterval(poll, 1000);
for (const signal of ["SIGINT","SIGTERM"]) process.once(signal,()=>{
  clearInterval(timer);
  child?.kill("SIGTERM");
});
