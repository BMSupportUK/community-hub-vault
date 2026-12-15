const fs = require('node:fs'), path = require('node:path');
const { packager } = require('@electron/packager');
const root = __dirname, shared = path.join(root, '../windows-tv-enabler'), work = '/tmp/helper-activator-build';
async function build(platform, arches) {
 const stage = path.join(work, 'stage-' + platform); fs.rmSync(stage, {recursive:true,force:true});
 for (const dir of ['electron','renderer','tools','windows-tv-enabler']) fs.mkdirSync(path.join(stage, dir),{recursive:true});
 for (const file of ['main.cjs','preload.cjs']) fs.copyFileSync(path.join(root,'electron',file),path.join(stage,'electron',file));
 for (const file of ['index.html','activator.css','activator.js']) fs.copyFileSync(path.join(root,'renderer',file),path.join(stage,'renderer',file));
 fs.copyFileSync(path.join(shared,'renderer/style.css'),path.join(stage,'renderer/base.css'));
 for (const file of ['core.cjs','discovery.cjs']) fs.copyFileSync(path.join(shared,file),path.join(stage,'windows-tv-enabler',file));
 fs.copyFileSync(path.join(root,'workflow.cjs'),path.join(stage,'workflow.cjs'));
 // workflow is at the stage root, so preserve its relative shared-core path via a nested directory.
 fs.mkdirSync(path.join(stage,'app'),{recursive:true});
 fs.renameSync(path.join(stage,'workflow.cjs'),path.join(stage,'app/workflow.cjs'));
 let main = fs.readFileSync(path.join(stage,'electron/main.cjs'),'utf8').replace("require('../workflow.cjs')", "require('../app/workflow.cjs')");
 fs.writeFileSync(path.join(stage,'electron/main.cjs'),main);
 fs.copyFileSync(path.join(root,'package.json'),path.join(stage,'package.json'));
 fs.copyFileSync(path.join(root,'README.md'),path.join(stage,'README.md'));
 fs.copyFileSync(path.join(shared,'tools/NOTICE.txt'),path.join(stage,'tools/NOTICE.txt'));
 if(platform==='win32') for(const file of ['adb.exe','AdbWinApi.dll','AdbWinUsbApi.dll']) fs.copyFileSync(path.join(shared,'tools',file),path.join(stage,'tools',file));
 else { if(!process.env.BM_MAC_ADB) throw new Error('BM_MAC_ADB is required'); fs.copyFileSync(process.env.BM_MAC_ADB,path.join(stage,'tools/adb')); fs.chmodSync(path.join(stage,'tools/adb'),0o755); }
 return packager({dir:stage,name:'BM Helper Activator',platform,arch:arches,electronVersion:'41.0.2',out:path.join(work,'packages'),overwrite:true,asar:false,
  icon:path.join(root,platform==='win32'?'icon.ico':'icon.icns'),
  ...(platform==='darwin'?{appBundleId:'uk.bmsupport.helperactivator',extendInfo:{NSLocalNetworkUsageDescription:'Find and activate BM Remote Helper on your Device over your home network.'}}:{})});
}
(async()=>{console.log(await build('win32','x64'));console.log(await build('darwin',['x64','arm64']));})().catch(e=>{console.error(e);process.exit(1);});
