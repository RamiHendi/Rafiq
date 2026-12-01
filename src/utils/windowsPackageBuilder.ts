import { AppSettings } from '../types/prayer';

export interface WindowsPackageFiles {
  'package.json': string;
  'vite.config.mjs': string;
  '.gitignore': string;
  '.github/workflows/release.yml': string;
  'build/installer.nsh': string;
  'electron/main.js': string;
  'electron/preload.js': string;
  'electron/gadget.html': string;
  'electron/alert.html': string;
  'electron/checkin.html': string;
  'electron/user-config.json': string;
  'run-rafiq.bat': string;
  'build-windows.bat': string;
  'README.md': string;
}

export function generateWindowsElectronFiles(_settings: AppSettings): WindowsPackageFiles {
  return {
    'package.json': '',
    'vite.config.mjs': '',
    '.gitignore': '',
    '.github/workflows/release.yml': '',
    'build/installer.nsh': '',
    'electron/main.js': '',
    'electron/preload.js': '',
    'electron/gadget.html': '',
    'electron/alert.html': '',
    'electron/checkin.html': '',
    'electron/user-config.json': '',
    'run-rafiq.bat': '',
    'build-windows.bat': '',
    'README.md': '',
  };
}

export async function downloadWindowsElectronZip(_settings: AppSettings): Promise<void> {}
