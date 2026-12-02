import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// On Windows, Webpack treats paths differing only in drive/folder casing as
// distinct modules, which duplicates Next.js internal LayoutRouterContext.
const canonicalCwd = fs.realpathSync.native(process.cwd());
const nextBin = path.join(canonicalCwd, "node_modules", "next", "dist", "bin", "next");

const child = spawn(
  process.execPath,
  [nextBin, "dev", "--webpack", ...process.argv.slice(2)],
  {
    cwd: canonicalCwd,
    stdio: "inherit",
    env: process.env,
  },
);

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
  } else {
    process.exit(code ?? 0);
  }
});
