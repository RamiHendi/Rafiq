!macro customInit
  Push $R0
  Push $R1
  StrCpy $R0 ""
  ReadRegStr $R0 HKCU "${UNINSTALL_REGISTRY_KEY}" "DisplayVersion"
  ${If} $R0 == ""
    ReadRegStr $R0 HKLM "${UNINSTALL_REGISTRY_KEY}" "DisplayVersion"
  ${EndIf}
  ${If} $R0 != ""
    ${IfNot} ${Silent}
      MessageBox MB_OKCANCEL|MB_ICONINFORMATION "Rafiq v$R0 is already installed on this PC.$\r$\n$\r$\nClick OK to close any running Rafiq instance, replace the existing version with Rafiq v${VERSION} in one step (your settings and prayer history will be kept), and continue in this installer.$\r$\n$\r$\nClick Cancel to exit without making changes." IDOK rafiq_continue_upgrade
      Pop $R1
      Pop $R0
      Abort
    ${EndIf}
    rafiq_continue_upgrade:
    nsExec::Exec 'taskkill /F /IM "Rafiq.exe" /T'
    Pop $R1
    Sleep 600
  ${EndIf}
  Pop $R1
  Pop $R0
!macroend

!macro customUnInstall
  Push $R0
  nsExec::Exec 'taskkill /F /IM "Rafiq.exe" /T'
  Pop $R0
  Sleep 400
  Pop $R0
!macroend
