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

/** Customer wording: the shared setup core says "TV"; this app always says "Device". */
const deviceWording = text => String(text ?? '').replace(/(?<!(?:Fire|Android|Google) )\bTV\b/g, 'Device');

/**
 * Decides what one finished connection-tool run means. A command run on the Device can end with its
 * own "no" answer (for example asking for an app that is not installed yet); that is an answer to read,
 * not a lost connection. Only a tool that could not start, a timeout or a real link fault is a failure,
 * and the failure always carries the tool's own reason so the customer sees what to fix.
 */
function adbOutcome(args, error, stdout = '', stderr = '') {
  const out = String(stdout ?? ''), err = String(stderr ?? '');
  if (!error) return { ok: true, output: out };
  const detail = (err.trim() || out.trim()).split(/\r?\n/).filter(Boolean).slice(-2).join(' ').slice(0, 220);
  if (typeof error.code === 'string') return { ok: false, message: `The Activator’s connection tool could not start (${error.code}). Reinstall BM Helper Activator and allow it through your security software.` };
  if (error.killed || error.signal) return { ok: false, message: 'The Device did not answer in time. Keep it awake on the same Wi-Fi, then try again.' };
  if (/device unauthorized|failed to authenticate/i.test(err + out)) return { ok: false, message: 'The Device has not allowed this computer yet. Look at the Device, choose Allow on the debugging box, then try again.' };
  const linkFault = /^(adb(\.exe)?: |error: |\* failed|cannot connect)/im.test(err) || /device offline|device '.*' not found|no devices|connection (refused|reset)|closed$/im.test(err);
  if (args.includes('shell') && !linkFault) return { ok: true, output: out + err };
  if (args[0] === 'connect' || args[0] === 'disconnect') return { ok: true, output: out + err };
  return { ok: false, message: `Could not communicate with the Device. Check its address, debugging setting and Allow prompt.${detail ? ` (${detail})` : ''}` };
}
module.exports = { activateHelper, validHost, ready, adbOutcome, deviceWording };
