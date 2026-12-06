import { AppSettings } from '../types/prayer';

export type WindowsPackageFiles = Record<string, string>;

export function generateWindowsRustFiles(_settings: AppSettings): WindowsPackageFiles {
  return {};
}

export async function downloadWindowsRustZip(_settings: AppSettings): Promise<void> {}
