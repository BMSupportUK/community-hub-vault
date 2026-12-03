/** Stage + package BM Support Installer for Mac (run with bun from the project root on Linux).
 *  Reuses windows-tv-enabler's main process, preload, renderer and core unchanged; only adb and packaging differ. */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const shared = path.join(__dirname, '../windows-tv-enabler');
const work = '/tmp/mac-enabler-build', stage = path.join(work, 'app');
const adb = process.env.BM_MAC_ADB; // universal adb from Google's platform-tools-latest-darwin.zip
if (!adb || !fs.existsSync(adb)) throw new Error('Set BM_MAC_ADB to the platform-tools darwin adb');
fs.rmSync(stage, { recursive: true, force: true });
for (const d of ['dist', 'electron', 'tools']) fs.mkdirSync(path.join(stage, d), { recursive: true });
for (const f of ['core.cjs', 'discovery.cjs']) fs.copyFileSync(path.join(shared, f), path.join(stage, f));
for (const f of ['main.cjs', 'preload.cjs']) fs.copyFileSync(path.join(shared, 'electron', f), path.join(stage, 'electron', f));
for (const f of fs.readdirSync(path.join(shared, 'renderer'))) fs.copyFileSync(path.join(shared, 'renderer', f), path.join(stage, 'dist', f));
fs.copyFileSync(adb, path.join(stage, 'tools/adb')); fs.chmodSync(path.join(stage, 'tools/adb'), 0o755);
fs.copyFileSync(path.join(shared, 'tools/NOTICE.txt'), path.join(stage, 'tools/NOTICE.txt'));
const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
fs.writeFileSync(path.join(stage, 'package.json'), JSON.stringify(pkg, null, 2));
console.log('Staged ' + stage);
