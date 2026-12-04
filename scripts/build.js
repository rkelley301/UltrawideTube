// Builds the Windows app with electron-builder, keeping every large file off C:.
// Output, temp files and caches all go to BUILD_ROOT.
//
//   npm run dist

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const BUILD_ROOT = process.env.ULTRAWIDE_BUILD_ROOT || 'D:\\Apps\\UltrawideTube';
const OUTPUT = path.join(BUILD_ROOT, 'dist');
const TEMP = path.join(BUILD_ROOT, '.build-temp');
const CACHE = path.join(BUILD_ROOT, '.builder-cache');

for (const dir of [OUTPUT, TEMP, CACHE]) fs.mkdirSync(dir, { recursive: true });

const env = {
  ...process.env,
  TEMP, TMP: TEMP,
  ELECTRON_BUILDER_CACHE: CACHE,
  ELECTRON_CACHE: CACHE,
};

const cli = require.resolve('electron-builder/cli.js');
const args = [
  cli, '--win',
  `--config.directories.output=${OUTPUT}`,
  // Reuse the Electron binary already in node_modules instead of downloading another copy.
  '--config.electronDist=node_modules/electron/dist',
];

console.log(`Building to ${OUTPUT}`);
const result = spawnSync(process.execPath, args, { stdio: 'inherit', env, cwd: path.join(__dirname, '..') });

fs.rmSync(TEMP, { recursive: true, force: true });
process.exit(result.status ?? 1);
