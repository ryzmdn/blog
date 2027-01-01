import { readdirSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const TEST_FILE_PATTERN = /\.test\.(ts|mts|js|mjs|cjs)$/;

function collectTestFiles(dir) {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectTestFiles(fullPath));
    } else if (entry.isFile() && TEST_FILE_PATTERN.test(entry.name)) {
      files.push(fullPath);
    }
  }

  return files.sort();
}

const testsDir = path.resolve(process.cwd(), "tests");
const testFiles = collectTestFiles(testsDir);

if (testFiles.length === 0) {
  console.error("No test files found in tests/.");
  process.exit(1);
}

const result = spawnSync(process.execPath, ["--test", ...testFiles], {
  stdio: "inherit",
});

process.exit(result.status ?? 1);
