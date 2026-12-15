Unicode true
!include "MUI2.nsh"
Name "BM Helper Activator"
OutFile "${OUTPUT}"
InstallDir "$LOCALAPPDATA\Programs\BM Helper Activator"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\BM Helper Activator.exe"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
Section "BM Helper Activator"
 SetOutPath "$INSTDIR"
 File /r "${APPDIR}\*.*"
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 CreateShortcut "$DESKTOP\BM Helper Activator.lnk" "$INSTDIR\BM Helper Activator.exe"
 CreateDirectory "$SMPROGRAMS\BM Helper Activator"
 CreateShortcut "$SMPROGRAMS\BM Helper Activator\BM Helper Activator.lnk" "$INSTDIR\BM Helper Activator.exe"
 CreateShortcut "$SMPROGRAMS\BM Helper Activator\Uninstall.lnk" "$INSTDIR\Uninstall.exe"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\BMHelperActivator" "DisplayName" "BM Helper Activator"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\BMHelperActivator" "DisplayVersion" "1.0.2"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\BMHelperActivator" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd
Section "Uninstall"
 Delete "$DESKTOP\BM Helper Activator.lnk"
 RMDir /r "$SMPROGRAMS\BM Helper Activator"
 RMDir /r "$INSTDIR"
 DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\BMHelperActivator"
SectionEnd
