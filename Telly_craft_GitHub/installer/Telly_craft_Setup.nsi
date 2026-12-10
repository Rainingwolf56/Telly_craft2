; Telly_craft installer (NSIS). Build with: makensis Telly_craft_Setup.nsi
; Put these next to this file before building:
;   Telly_craft-1.0.jar   (the compiled mod)
;   logo.ico              (icon)
Unicode true
!include "MUI2.nsh"

Name "Telly_craft"
OutFile "Telly_craft_Setup.exe"
InstallDir "$APPDATA\.minecraft"
RequestExecutionLevel user
!define MUI_ICON "logo.ico"
!define MUI_UNICON "logo.ico"

!define MUI_DIRECTORYPAGE_TEXT_TOP "Choose your Minecraft folder (the one that contains the 'mods' folder). Forge 1.8.9 must already be installed."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Section "Install"
  CreateDirectory "$INSTDIR\mods"
  SetOutPath "$INSTDIR\mods"
  File "Telly_craft-1.0.jar"
  SetOutPath "$INSTDIR\Telly_craft"
  File "logo.ico"
  WriteUninstaller "$INSTDIR\Telly_craft\Uninstall.exe"
  CreateShortcut "$DESKTOP\Telly_craft.lnk" "$PROGRAMFILES\Minecraft Launcher\MinecraftLauncher.exe" "" "$INSTDIR\Telly_craft\logo.ico"
SectionEnd

Section "Uninstall"
  Delete "$INSTDIR\..\mods\Telly_craft-1.0.jar"
  Delete "$DESKTOP\Telly_craft.lnk"
  Delete "$INSTDIR\logo.ico"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
