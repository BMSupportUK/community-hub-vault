const { test, expect } = require('bun:test');
const fs = require('node:fs');
const path = require('node:path');

const script = fs.readFileSync(path.join(__dirname, '..', 'installer.nsi'), 'utf8');

test('the guided Windows installer always shows its PIN page before installation', () => {
  expect(script).toContain('Page custom PinPage PinPageLeave');
  expect(script.indexOf('Page custom PinPage PinPageLeave')).toBeLessThan(script.indexOf('!insertmacro MUI_PAGE_INSTFILES'));
  expect(script).not.toContain('Var PinNeeded');
  expect(script).not.toContain('$PinNeeded');
});

test('an existing install or silent mode cannot bypass the website PIN', () => {
  expect(script).not.toContain('ReadRegStr $0 HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\BMPlayer" "DisplayName"');
  expect(script).not.toContain('${If} ${FileExists} "$LOCALAPPDATA\\Programs\\BM Player\\BM Player.exe"');
  expect(script).toMatch(/Function \.onInit\s+\$\{If\} \$\{Silent\}\s+Abort\s+\$\{EndIf\}\s+FunctionEnd/);
});

test('only the website OK marker passes the PIN page', () => {
  expect(script).toContain('${If} $2 == "BM-PIN-OK"');
  expect(script).toContain('${PIN_URL}$PinValue');
  expect(script).toContain('${NSD_SetTextLimit} $PinField 6');
});
