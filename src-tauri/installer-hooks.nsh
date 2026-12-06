!macro NSIS_HOOK_PREINSTALL
  ; Gracefully stop any running Rafiq tray instance before replacing files
  ; User settings and prayer history in AppData are preserved automatically.
  nsExec::Exec 'taskkill /F /IM "Rafiq.exe" /T'
  Pop $0
  nsExec::Exec 'taskkill /F /IM "rafiq.exe" /T'
  Pop $0
  Sleep 500
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  nsExec::Exec 'taskkill /F /IM "Rafiq.exe" /T'
  Pop $0
  nsExec::Exec 'taskkill /F /IM "rafiq.exe" /T'
  Pop $0
  Sleep 400
!macroend
