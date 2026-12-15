const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const work = '/tmp/helper-activator-build';
const packages = path.join(work, 'packages');
const release = path.join(work, 'release');
const name = 'BM Helper Activator';
function mergeMac(x64, arm64, output) {
  fs.rmSync(output, { recursive: true, force: true });
  fs.cpSync(x64, output, { recursive: true, verbatimSymlinks: true });
  function walk(dir, relative = '') {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const rel = path.join(relative, entry.name), source = path.join(dir, entry.name), target = path.join(output, rel);
      if (entry.isDirectory()) { walk(source, rel); continue; }
      if (entry.isSymbolicLink()) {
        if (fs.readlinkSync(source) !== fs.readlinkSync(target)) throw new Error(`Different symlink: ${rel}`);
        continue;
      }
      if (!fs.existsSync(target)) {
        if (!/^v8_context_snapshot\.arm64\.bin$/.test(entry.name)) throw new Error(`Unexpected ARM-only file: ${rel}`);
        fs.copyFileSync(source, target); continue;
      }
      const a = fs.readFileSync(target), b = fs.readFileSync(source);
      if (createHash('sha256').update(a).digest('hex') === createHash('sha256').update(b).digest('hex')) continue;
      if (a.subarray(0, 4).toString('hex') !== 'cffaedfe' || b.subarray(0, 4).toString('hex') !== 'cffaedfe') throw new Error(`Unexpected non-code difference: ${rel}`);
      execFileSync('lipo', [target, source, '-create', '-output', `${target}.universal`], { stdio: 'inherit' });
      fs.chmodSync(`${target}.universal`, fs.statSync(target).mode);
      fs.renameSync(`${target}.universal`, target);
    }
  }
  walk(arm64);
}
async function finish() {
  fs.mkdirSync(release, { recursive: true });
  const app = path.join(release, `${name}.app`);
  mergeMac(path.join(packages, `${name}-darwin-x64`, `${name}.app`), path.join(packages, `${name}-darwin-arm64`, `${name}.app`), app);
  const entitlements = path.join(work, 'entitlements.plist');
  fs.writeFileSync(entitlements, '<?xml version="1.0"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict><key>com.apple.security.cs.allow-jit</key><true/><key>com.apple.security.cs.allow-unsigned-executable-memory</key><true/></dict></plist>');
  execFileSync('rcodesign', ['sign', '--entitlements-xml-file', `main:${entitlements}`, app], { stdio: 'inherit' });
  const zip = path.join(release, 'BM-Helper-Activator-1.0.1-Mac-universal.zip');
  fs.rmSync(zip, { force: true });
  execFileSync('zip', ['-qry', zip, `${name}.app`], { cwd: release, stdio: 'inherit' });
  execFileSync('makensis', [
    `-DOUTPUT=${path.join(release, 'BM-Helper-Activator-1.0.1-Windows.exe')}`,
    `-DAPPDIR=${path.join(packages, `${name}-win32-x64`)}`,
    path.join(__dirname, 'installer.nsi'),
  ], { stdio: 'inherit' });
  console.log('Finished downloads in', release);
}
finish().catch(error => { console.error(error); process.exit(1); });