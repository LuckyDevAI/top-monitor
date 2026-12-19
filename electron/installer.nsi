Unicode true
!include "MUI2.nsh"
Name "TOP MONITOR"
OutFile "${OUTPUT}"
InstallDir "$LOCALAPPDATA\Programs\TOP-MONITOR"
InstallDirRegKey HKCU "Software\TOP-MONITOR" "InstallDir"
RequestExecutionLevel user
SetCompressor zlib
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\TOP-MONITOR.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Avvia TOP MONITOR"
!insertmacro MUI_PAGE_WELCOME
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE ValidateDestination
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Italian"
!insertmacro MUI_LANGUAGE "English"
Function ValidateDestination
 IfFileExists "$INSTDIR\top-monitor-install.marker" destination_ok
 FindFirst $0 $1 "$INSTDIR\*"
 destination_loop:
 StrCmp $1 "" destination_empty
 StrCmp $1 "." destination_next
 StrCmp $1 ".." destination_next
 FindClose $0
 MessageBox MB_OK|MB_ICONEXCLAMATION "Scegli una cartella vuota o una precedente installazione di TOP MONITOR."
 Abort
 destination_next:
 FindNext $0 $1
 Goto destination_loop
 destination_empty:
 FindClose $0
 destination_ok:
FunctionEnd
Section "TOP MONITOR"
 SetShellVarContext current
 SetOutPath "$INSTDIR"
 File /r "${APPDIR}/*"
 FileOpen $0 "$INSTDIR\top-monitor-install.marker" w
 FileWrite $0 "TOP MONITOR ${VERSION}"
 FileClose $0
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 CreateDirectory "$SMPROGRAMS\TOP MONITOR"
 CreateShortcut "$SMPROGRAMS\TOP MONITOR\TOP MONITOR.lnk" "$INSTDIR\TOP-MONITOR.exe"
 CreateShortcut "$SMPROGRAMS\TOP MONITOR\Disinstalla.lnk" "$INSTDIR\Uninstall.exe"
 WriteRegStr HKCU "Software\TOP-MONITOR" "InstallDir" "$INSTDIR"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "TOP MONITOR" '$\"$INSTDIR\TOP-MONITOR.exe$\"'
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\TOP-MONITOR" "DisplayName" "TOP MONITOR"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\TOP-MONITOR" "DisplayVersion" "${VERSION}"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\TOP-MONITOR" "UninstallString" '$\"$INSTDIR\Uninstall.exe$\"'
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\TOP-MONITOR" "DisplayIcon" "$INSTDIR\TOP-MONITOR.exe"
 WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\TOP-MONITOR" "NoModify" 1
 WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\TOP-MONITOR" "NoRepair" 1
SectionEnd
Section "Uninstall"
 SetShellVarContext current
 DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "TOP MONITOR"
 DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\TOP-MONITOR"
 DeleteRegKey HKCU "Software\TOP-MONITOR"
 Delete "$SMPROGRAMS\TOP MONITOR\TOP MONITOR.lnk"
 Delete "$SMPROGRAMS\TOP MONITOR\Disinstalla.lnk"
 RMDir "$SMPROGRAMS\TOP MONITOR"
 !include "${UNINSTALL_MANIFEST}"
 Delete "$INSTDIR\top-monitor-install.marker"
 Delete "$INSTDIR\Uninstall.exe"
 RMDir "$INSTDIR"
SectionEnd