const core = require('../windows-tv-enabler/core.cjs');
const validHost = host => {
  const { ip, port } = core.splitAddress(host);
  return core.privateAddress(ip) && port !== null;
};
const ready = checks => !!(checks?.adb && checks.helper && checks.control && checks.accessibility);

/** Local, customer-approved setup only: no website PIN, ticket, order or session claim. */
async function activateHelper(host, progress, deps) {
  if (!validHost(host)) throw new Error('Enter the Device’s private IP address and debugging port.');
  progress('Checking the Device — approve debugging on its screen.');
  let checks = await deps.check(host);
  if (!ready(checks)) {
    progress('Preparing BM Remote Helper on the Device…');
    await deps.installHelper(host);
    progress('Preparing the bundled remote control…');
    await deps.installControl(host);
    progress('Turning on remote control…');
    await deps.activate(host);
    progress('Checking that remote control is enabled…');
    checks = await deps.check(host);
  }
  if (!ready(checks)) throw new Error('The Device has not confirmed full remote control. Nothing is ready to share yet.');
  await deps.open(host);
  progress('Remote control is ready. Read the code on the Device to staff.');
  const value = await deps.readCode(host);
  return { ready: true, code: /^\d{6}$/.test(String(value ?? '')) ? value : null };
}
module.exports = { activateHelper, validHost, ready };
