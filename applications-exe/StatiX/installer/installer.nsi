; StatiX — installateur Windows avec NSIS (https://nsis.sourceforge.io)
; Compile avec :  makensis installer.nsi
; Produit       :  StatiX-Setup.exe

!define APPNAME     "StatiX"
!define PUBLISHER   "Med Lemsyeh"
!define VERSION     "1.0.0"

Name            "${APPNAME} by ${PUBLISHER}"
OutFile         "StatiX-Setup.exe"
InstallDir      "$LOCALAPPDATA\${APPNAME}"
InstallDirRegKey HKCU "Software\${APPNAME}" "InstallDir"
RequestExecutionLevel user
SetCompressor    lzma

Page directory
Page instfiles

UninstPage uninstConfirm
UninstPage instfiles

Section "Installer ${APPNAME}"
    SetOutPath "$INSTDIR"
    File "StatiX.exe"
    CreateDirectory "$SMPROGRAMS\${APPNAME}"
    CreateShortcut "$DESKTOP\${APPNAME}.lnk" "$INSTDIR\StatiX.exe"
    CreateShortcut "$SMPROGRAMS\${APPNAME}\${APPNAME}.lnk" "$INSTDIR\StatiX.exe"
    WriteRegStr HKCU "Software\${APPNAME}" "InstallDir" "$INSTDIR"
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPNAME}" "DisplayName" "${APPNAME} by ${PUBLISHER}"
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPNAME}" "DisplayVersion" "${VERSION}"
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPNAME}" "Publisher" "${PUBLISHER}"
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPNAME}" "DisplayIcon" "$INSTDIR\StatiX.exe"
    WriteUninstaller "$INSTDIR\Uninstall.exe"
SectionEnd

Section "Uninstall"
    Delete "$DESKTOP\${APPNAME}.lnk"
    Delete "$SMPROGRAMS\${APPNAME}\${APPNAME}.lnk"
    RMDir "$SMPROGRAMS\${APPNAME}"
    Delete "$INSTDIR\StatiX.exe"
    Delete "$INSTDIR\Uninstall.exe"
    RMDir "$INSTDIR"
    DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPNAME}"
    DeleteRegKey HKCU "Software\${APPNAME}"
SectionEnd
