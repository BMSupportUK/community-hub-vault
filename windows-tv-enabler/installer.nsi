Unicode true
!include "MUI2.nsh"
Name "BM Support Installer"
OutFile "${OUTPUT}"
InstallDir "$LOCALAPPDATA\Programs\BM TV Enabler"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ABORTWARNING
!define MUI_ICON "build.ico"
!define MUI_UNICON "build.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\BM TV Enabler.exe"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
Section "BM Support Installer"
  SetOutPath "$INSTDIR"
  File /r "${APPDIR}\*.*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  Delete "$DESKTOP\BM TV Enabler.lnk"
  Delete "$SMPROGRAMS\BM TV Enabler\BM TV Enabler.lnk"
  CreateDirectory "$SMPROGRAMS\BM TV Enabler"
  CreateShortcut "$SMPROGRAMS\BM TV Enabler\BM Support Installer.lnk" "$INSTDIR\BM TV Enabler.exe"
  CreateShortcut "$SMPROGRAMS\BM TV Enabler\Uninstall.lnk" "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\BM Support Installer.lnk" "$INSTDIR\BM TV Enabler.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\BMTVEnabler" "DisplayName" "BM Support Installer"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\BMTVEnabler" "DisplayVersion" "1.65.0"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\BMTVEnabler" "Publisher" "BM Support"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\BMTVEnabler" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd
Section "Uninstall"
  Delete "$DESKTOP\BM TV Enabler.lnk"
  Delete "$DESKTOP\BM Support Installer.lnk"
  RMDir /r "$SMPROGRAMS\BM TV Enabler"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\BMTVEnabler"
SectionEnd