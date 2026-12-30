/** Stage the Mac app (run with bun from the project root). Shares the Windows player's main process, renderer and logic. */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const root = __dirname, shared = path.join(root, '../windows-bm-player');
const stage = '/tmp/mac-player-build/app';
fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(path.join(stage, 'dist'), { recursive: true });
fs.mkdirSync(path.join(stage, 'electron'), { recursive: true });
fs.copyFileSync(path.join(shared,'vpn.cjs'),path.join(stage,'vpn.cjs'));
fs.copyFileSync(path.join(shared,'movie-description.cjs'),path.join(stage,'movie-description.cjs'));
fs.copyFileSync(path.join(shared,'playlist-download.cjs'),path.join(stage,'playlist-download.cjs'));fs.copyFileSync(path.join(shared,'playlist-bars.cjs'),path.join(stage,'playlist-bars.cjs'));
fs.copyFileSync(path.join(shared,'vpn-native.cjs'),path.join(stage,'vpn-native.cjs'));
for(const arch of ['amd64','arm64']){const dir=path.join(stage,'tools/vpn',arch);fs.mkdirSync(dir,{recursive:true});execFileSync(process.env.BM_GO||'go',['build','-trimpath','-ldflags=-s -w','-o',path.join(dir,'bm-vpn'),'.'],{cwd:path.join(shared,'vpn-tunnel'),env:{...process.env,CGO_ENABLED:'0',GOOS:'darwin',GOARCH:arch},stdio:'inherit'});}
execFileSync('bun', ['build', path.join(shared,'sports-context.cjs'), '--target=node','--format=cjs','--outfile='+path.join(stage,'sports-context.cjs')], {stdio:'inherit'});
execFileSync('lovable-assets', ['get', '--overwrite', '--file', path.join(root, '../src/assets/player-family-intro.mp4.asset.json'), '-o', path.join(stage, 'dist/player-intro.mp4')], { stdio: 'inherit' });
execFileSync('lovable-assets', ['get', '--overwrite', '--file', path.join(root, '../src/assets/player-christmas-intro.mp4.asset.json'), '-o', path.join(stage, 'dist/player-intro-christmas.mp4')], { stdio: 'inherit' });
execFileSync('bun', ['build', path.join(root, 'renderer/entry.jsx'), '--target=browser', '--minify', '--outfile=' + path.join(stage, 'dist/app.js')], { stdio: 'inherit' });
fs.copyFileSync(path.join(root, 'package.json'), path.join(stage, 'package.json'));
fs.copyFileSync(path.join(shared,'fixture-guide.cjs'),path.join(stage,'fixture-guide.cjs'));
fs.copyFileSync(path.join(shared,'xmltv.cjs'),path.join(stage,'xmltv.cjs'));
for (const file of ['device-lock.cjs','network-test.cjs','live-search.cjs','search-match.cjs','recent-searches.cjs','continue-watching.cjs','text-scale.cjs','self-check.cjs','catchup-start.cjs','channel-link.cjs','core.cjs', 'playback-core.cjs', 'account-gate.cjs','install-pin.cjs', 'startup-refresh.cjs', 'sound-boost.cjs', 'stream-recovery.cjs', 'backup-switch.cjs','player-controls.cjs', 'progress-sync.cjs', 'letterbox.cjs', 'feed-status.cjs','radio-channel.cjs','checkin.cjs','channel-variants.cjs','auto-backup.cjs','category-order.cjs','epg-category.cjs','watch-request.cjs','safe-error.cjs','theme.cjs','parental.cjs','hub-split.cjs','event-channel.cjs','episode-alerts.cjs','favourite-sync.cjs']) fs.copyFileSync(path.join(shared, file), path.join(stage, file));
for (const file of ['main.cjs', 'preload.cjs']) fs.copyFileSync(path.join(shared, 'electron', file), path.join(stage, 'electron', file));
fs.copyFileSync(path.join(root, 'electron/mac-engine.cjs'), path.join(stage, 'electron/mac-engine.cjs'));
fs.copyFileSync(path.join(root, 'renderer/index.html'), path.join(stage, 'dist/index.html'));
fs.copyFileSync(path.join(shared, 'renderer/app.css'), path.join(stage, 'dist/app.css'));
for (const [src, dest] of [['home_background.jpg', 'home.jpg'], ['expired_art.jpg', 'expired.jpg'], ['bm_logo.png', 'logo.png'], ['preview_family.jpg', 'preview_family.jpg'], ['radio_studio.jpg', 'radio_studio.jpg'], ['family_tv.jpg', 'family_tv.jpg']]) fs.copyFileSync(path.join(root, '../tv-player/app/src/main/res/drawable-nodpi', src), path.join(stage, 'dist', dest));
console.log('Staged Mac app at ' + stage + '. Package with @electron/packager --platform=darwin, then ad-hoc sign with rcodesign and zip.');
