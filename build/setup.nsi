Unicode true
Name "Vigil"
OutFile "../dist/Vigil-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\Vigil"
RequestExecutionLevel user
AutoCloseWindow true
; Smaller download by default. Use FAST=1 while testing: a bigger file, built in seconds.
!ifdef FAST
SetCompressor zlib
!else
SetCompressor /SOLID lzma
!endif
Icon "../assets/icon.ico"
UninstallIcon "../assets/icon.ico"
!define K "Software\Microsoft\Windows\CurrentVersion\Uninstall\Vigil"
Page instfiles
UninstPage uninstConfirm
UninstPage instfiles
Section
  ; Ask a running Vigil to go, so its files can be replaced. The helper leaves with it and puts the taskbar back.
  nsExec::Exec 'taskkill /IM Vigil.exe'
  Sleep 1500
  nsExec::Exec 'taskkill /F /IM Vigil.exe'
  Sleep 700
  ; Vigil was called Stoep for its first test build. Clear that copy away.
  nsExec::Exec 'taskkill /F /IM Stoep.exe'
  Sleep 700
  Delete "$SMPROGRAMS\Stoep.lnk"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Stoep"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "za.stoep.app"
  RMDir /r "$LOCALAPPDATA\Programs\Stoep"
  RMDir /r "$INSTDIR\resources\app"
  SetOutPath "$INSTDIR"
  File /r "../dist/Vigil/*"
  CreateShortCut "$SMPROGRAMS\Vigil.lnk" "$INSTDIR\Vigil.exe"
  WriteUninstaller "$INSTDIR\Remove Vigil.exe"
  WriteRegStr HKCU "${K}" "DisplayName" "Vigil"
  WriteRegStr HKCU "${K}" "DisplayIcon" "$INSTDIR\Vigil.exe"
  WriteRegStr HKCU "${K}" "UninstallString" '"$INSTDIR\Remove Vigil.exe"'
  IfSilent +2
  Exec '"$INSTDIR\Vigil.exe"'
SectionEnd
Section Uninstall
  nsExec::Exec 'taskkill /IM Vigil.exe'
  Sleep 1500
  nsExec::Exec 'taskkill /F /IM Vigil.exe'
  Sleep 700
  Delete "$SMPROGRAMS\Vigil.lnk"
  DeleteRegKey HKCU "${K}"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "za.vigil.app"
  RMDir /r "$LOCALAPPDATA\Programs\Vigil"
SectionEnd
