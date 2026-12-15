(() => {
  const $ = id => document.getElementById(id);
  let type = 'amazon', step = 'intro', busy = false;
  const names = ['intro', 'debugging', 'connect', 'done'];
  function show(next) { step = next; names.forEach(id => $(id).hidden = id !== next); $('back').hidden = next === 'intro' || next === 'done'; $('again').hidden = next !== 'done'; }
  function say(text, error = false) { $('status').textContent = text; $('status').classList.toggle('error', error); }
  function setBusy(value) { busy = value; document.querySelectorAll('button, input').forEach(node => node.disabled = value); }
  function clean(error) { return String(error?.message || error).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''); }
  $('version').textContent = `${window.bmHelper.platform === 'darwin' ? 'MAC' : 'WINDOWS'} · V${window.bmHelper.version}`;
  $('footer').textContent = window.bmHelper.platform === 'darwin' ? 'BM Support · Mac: right-click the app and choose Open on first use.' : 'BM Support · Windows 10 / 11 (64-bit). Unsigned: Windows may show an unknown-publisher warning.';
  window.bmHelper.progress(text => say(text));
  for (const kind of ['amazon', 'android']) $(kind).onclick = () => {
    type = kind; say('');
    $('debug-help').textContent = type === 'amazon'
      ? 'On the Device: Settings › My Fire TV › Developer options › ADB debugging — switch it on.\n\nIf Developer options is missing, open My Fire TV › About, press the Device name seven times, then go back. Find the IP address under About › Network.'
      : 'On the Device: Settings › System › About — press Android TV OS build seven times if Developer options is missing.\n\nOpen Developer options and switch on Network debugging or Wireless debugging. For Wireless debugging, note the main IP address and port, then open Pair device with pairing code.';
    $('wireless').hidden = type !== 'android'; show('debugging');
  };
  $('debug-next').onclick = () => show('connect');
  $('back').onclick = () => { if (!busy) { say(''); show(step === 'connect' ? 'debugging' : 'intro'); } };
  $('again').onclick = () => { say(''); $('helper-code').hidden = true; $('helper-code').textContent = ''; $('host').value = ''; $('devices').replaceChildren(); show('intro'); };
  $('scan').onclick = async () => {
    setBusy(true); say('Looking for Devices on your home network…');
    try {
      const found = await window.bmHelper.scan(type); $('devices').replaceChildren();
      for (const d of found) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'device'; b.setAttribute('aria-pressed', 'false');
        const label = document.createElement('span'); label.textContent = `${d.name || 'Device'} · ${d.address}`;
        const state = document.createElement('span'); state.className = d.debugging ? 'state' : 'state unreachable';
        state.textContent = d.debugging ? 'Debugging reachable' : 'Debugging not reachable — check switch';
        b.append(label, state);
        b.onclick = () => {
          $('devices').querySelectorAll('button').forEach(o => { o.classList.remove('selected'); o.setAttribute('aria-pressed', 'false'); });
          b.classList.add('selected'); b.setAttribute('aria-pressed', 'true'); $('host').value = d.address;
          say('Device selected. Press Activate BM Remote Helper and approve debugging on its screen.');
        };
        $('devices').append(b);
      }
      say(found.length ? 'Select your Device. Nothing has been activated yet.' : 'No Devices found. Enter the address shown in your Device’s settings.');
    } catch (error) { say(clean(error), true); } finally { setBusy(false); }
  };
  $('pair').onclick = async () => {
    setBusy(true);
    try { await window.bmHelper.pair($('host').value.trim(), $('pair-host').value.trim(), $('pair-code').value.trim()); say('Device paired. Press Activate BM Remote Helper to continue.'); }
    catch (error) { say(clean(error), true); } finally { setBusy(false); }
  };
  $('activate').onclick = async () => {
    setBusy(true); say('Connecting — approve debugging on your Device.');
    try {
      const result = await window.bmHelper.activate($('host').value.trim());
      if (result?.ready !== true) throw new Error('Remote control has not been confirmed. Please try again.');
      $('helper-code').hidden = !/^\d{6}$/.test(String(result.code ?? ''));
      $('helper-code').textContent = $('helper-code').hidden ? '' : `${result.code.slice(0, 3)} ${result.code.slice(3)}`;
      show('done'); say('Remote control is ready. Give staff the code shown on your Device.');
    } catch (error) { say(clean(error), true); } finally { setBusy(false); }
  };
  show('intro');
})();
