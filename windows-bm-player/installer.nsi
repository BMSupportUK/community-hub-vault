Unicode true
!include "MUI2.nsh"
!include "nsDialogs.nsh"
!include "LogicLib.nsh"
Name "BM Player"
OutFile "${OUTPUT}"
InstallDir "$LOCALAPPDATA\Programs\BM Player"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ABORTWARNING
!define MUI_ICON "build.ico"
!define MUI_UNICON "build.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\BM Player.exe"
!insertmacro MUI_PAGE_WELCOME
Page custom PinPage PinPageLeave
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
Var PinDialog
Var PinField
Var PinValue
Var PinNeeded
!define PIN_URL "https://bmsupport.uk/api/public/player-install-pin?platform=windows&pin="
; A first install needs the website PIN from the BM Player install guide. A PC that already has BM Player
; (an update) is never asked, and a silent run cannot skip the PIN on a first install.
Function .onInit
  StrCpy $PinNeeded 1
  ReadRegStr $0 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\BMPlayer" "DisplayName"
  ${If} $0 != ""
    StrCpy $PinNeeded 0
  ${EndIf}
  ${If} ${FileExists} "$LOCALAPPDATA\Programs\BM Player\BM Player.exe"
    StrCpy $PinNeeded 0
  ${EndIf}
  ${If} ${Silent}
  ${AndIf} $PinNeeded == 1
    Abort
  ${EndIf}
FunctionEnd
Function PinPage
  ${If} $PinNeeded != 1
    Abort
  ${EndIf}
  !insertmacro MUI_HEADER_TEXT "Enter your website PIN" "BM Player installs as soon as your PIN is accepted."
  nsDialogs::Create 1018
  Pop $PinDialog
  ${If} $PinDialog == error
    Abort
  ${EndIf}
  ${NSD_CreateLabel} 0 0 100% 44u "Sign in at bmsupport.uk and open Install Guides, then BM Player | Windows. Type the six-digit PIN shown there and click Next.$\r$\n$\r$\nThis computer needs to be connected to the internet."
  Pop $0
  ${NSD_CreateLabel} 0 54u 100% 10u "Website PIN"
  Pop $0
  ${NSD_CreateNumber} 0 66u 80u 14u "$PinValue"
  Pop $PinField
  ${NSD_SetTextLimit} $PinField 6
  ${NSD_SetFocus} $PinField
  nsDialogs::Show
FunctionEnd
Function PinPageLeave
  ${NSD_GetText} $PinField $PinValue
  ; Digits only: the PIN goes onto a command line, so nothing else may ever reach it.
  StrLen $0 $PinValue
  StrCpy $4 0
  StrCpy $5 1
  ${DoWhile} $4 < $0
    StrCpy $3 $PinValue 1 $4
    ${If} $3 != "0"
    ${AndIf} $3 != "1"
    ${AndIf} $3 != "2"
    ${AndIf} $3 != "3"
    ${AndIf} $3 != "4"
    ${AndIf} $3 != "5"
    ${AndIf} $3 != "6"
    ${AndIf} $3 != "7"
    ${AndIf} $3 != "8"
    ${AndIf} $3 != "9"
      StrCpy $5 0
    ${EndIf}
    IntOp $4 $4 + 1
  ${Loop}
  ${If} $0 != 6
  ${OrIf} $5 != 1
    MessageBox MB_OK|MB_ICONEXCLAMATION "Enter all six digits of your website PIN."
    Abort
  ${EndIf}
  StrCpy $1 ""
  nsExec::ExecToStack '"$SYSDIR\curl.exe" -s -m 25 "${PIN_URL}$PinValue"'
  Pop $0
  Pop $1
  StrCpy $2 $1 9
  ${If} $2 != "BM-PIN-OK"
  ${AndIf} $2 != "BM-PIN-NO"
  ${AndIf} $2 != "BM-PIN-WA"
    ; Older Windows 10 has no curl: ask through PowerShell instead.
    StrCpy $1 ""
    nsExec::ExecToStack 'powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12; (Invoke-WebRequest -UseBasicParsing -TimeoutSec 25 -Uri \"${PIN_URL}$PinValue\").Content"'
    Pop $0
    Pop $1
    StrCpy $2 $1 9
  ${EndIf}
  ${If} $2 == "BM-PIN-OK"
    StrCpy $PinNeeded 0
  ${ElseIf} $2 == "BM-PIN-NO"
    MessageBox MB_OK|MB_ICONEXCLAMATION "That PIN is not right.$\r$\n$\r$\nCheck the six digits in the BM Player install guide on bmsupport.uk. A PIN lasts 24 hours - press Make a new PIN there if yours is older."
    Abort
  ${ElseIf} $2 == "BM-PIN-WA"
    MessageBox MB_OK|MB_ICONEXCLAMATION "Too many wrong PINs were tried. Wait an hour, then try again."
    Abort
  ${Else}
    MessageBox MB_OK|MB_ICONEXCLAMATION "BM Support could not be reached to check your PIN.$\r$\n$\r$\nCheck this computer is connected to the internet, then click Next again."
    Abort
  ${EndIf}
FunctionEnd
Section "BM Player"
  ; A running BM Player (or a leftover background process) locks its DLLs,
  ; which makes every file fail with "Error opening file for writing".
  DetailPrint "Closing BM Player if it is running..."
  StrCpy $1 0
  close_loop:
    ; Full path: a 32-bit installer cannot always find taskkill on PATH.
    nsExec::Exec '"$SYSDIR\taskkill.exe" /F /T /IM "BM Player.exe"'
    Pop $0
    nsExec::Exec 'powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command "Get-Process | Where-Object { $$_.Path -like \"$INSTDIR\*\" } | Stop-Process -Force"'
    Pop $0
    Sleep 1500
    IfFileExists "$INSTDIR\libEGL.dll" 0 files_free
    ClearErrors
    FileOpen $2 "$INSTDIR\libEGL.dll" a
    IfErrors still_locked
    FileClose $2
    Goto files_free
  still_locked:
    IntOp $1 $1 + 1
    IntCmp $1 5 ask_user close_loop ask_user
  ask_user:
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "BM Player is still open.$\r$\n$\r$\nClose BM Player (or restart the computer), then click Retry." IDRETRY close_retry
    Abort
  close_retry:
    StrCpy $1 0
    Goto close_loop
  files_free:
  SetOutPath "$INSTDIR"
  File /r "${APPDIR}\*.*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateDirectory "$SMPROGRAMS\BM Player"
  CreateShortcut "$SMPROGRAMS\BM Player\BM Player.lnk" "$INSTDIR\BM Player.exe" "" "$INSTDIR\resources\app\build.ico"
  CreateShortcut "$SMPROGRAMS\BM Player\Uninstall.lnk" "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\BM Player.lnk" "$INSTDIR\BM Player.exe" "" "$INSTDIR\resources\app\build.ico"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\BMPlayer" "DisplayName" "BM Player"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\BMPlayer" "DisplayVersion" "0.4.167"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\BMPlayer" "Publisher" "BM Support"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\BMPlayer" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\BMPlayer" "DisplayIcon" "$INSTDIR\resources\app\build.ico"
SectionEnd
Section "Uninstall"
  Delete "$DESKTOP\BM Player.lnk"
  RMDir /r "$SMPROGRAMS\BM Player"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\BMPlayer"
SectionEnd