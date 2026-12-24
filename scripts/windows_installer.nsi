; MiniMind Pro Windows 安装程序：默认安装到 Program Files，可自由选择目录。
!include "MUI2.nsh"

!ifndef VERSION
  !define VERSION "9.0.0"
!endif
!ifndef OUTFILE
  !define OUTFILE "MiniMindPro-v${VERSION}-windows-x64-setup.exe"
!endif

Unicode True
Name "MiniMind Pro"
OutFile "${OUTFILE}"
InstallDir "$PROGRAMFILES64\MiniMind Pro"
InstallDirRegKey HKLM "Software\MiniMindPro" "InstallDir"
RequestExecutionLevel admin
SetCompressor /SOLID lzma

!define MUI_ICON "webui\assets\app-icon.ico"
!define MUI_UNICON "webui\assets\app-icon.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\MiniMindPro.exe"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "SimpChinese"

Section "MiniMind Pro" Main
  SetShellVarContext all
  SetOutPath "$INSTDIR"
  SetOverwrite on
  File /r "dist\MiniMindPro\*.*"

  WriteRegStr HKLM "Software\MiniMindPro" "InstallDir" "$INSTDIR"
  WriteUninstaller "$INSTDIR\Uninstall.exe"

  CreateShortcut "$SMPROGRAMS\MiniMind Pro.lnk" "$INSTDIR\MiniMindPro.exe" "" "$INSTDIR\MiniMindPro.exe" 0
  CreateShortcut "$DESKTOP\MiniMind Pro.lnk" "$INSTDIR\MiniMindPro.exe" "" "$INSTDIR\MiniMindPro.exe" 0

  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\MiniMindPro" "DisplayName" "MiniMind Pro"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\MiniMindPro" "DisplayVersion" "${VERSION}"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\MiniMindPro" "DisplayIcon" "$INSTDIR\MiniMindPro.exe"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\MiniMindPro" "Publisher" "lcz-ok"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\MiniMindPro" "InstallLocation" "$INSTDIR"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\MiniMindPro" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\MiniMindPro" "NoModify" 1
  WriteRegDWORD HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\MiniMindPro" "NoRepair" 1
SectionEnd

Section "Uninstall"
  SetShellVarContext all
  Delete "$SMPROGRAMS\MiniMind Pro.lnk"
  Delete "$DESKTOP\MiniMind Pro.lnk"
  DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\MiniMindPro"
  DeleteRegKey HKLM "Software\MiniMindPro"
  RMDir /r "$INSTDIR"
SectionEnd
