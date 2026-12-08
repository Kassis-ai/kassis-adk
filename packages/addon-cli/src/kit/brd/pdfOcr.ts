/**
 * Reads words from scanned PDF page images. The file bytes stay unchanged.
 * Windows uses the built-in recognizer. Other systems use tesseract when it is installed.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SCRIPT = `
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
function Await-WinRt($op, $type) {
  $method = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'
  } | Select-Object -First 1
  $task = $method.MakeGenericMethod($type).Invoke($null, @($op))
  $task.Wait(-1) | Out-Null
  $task.Result
}
$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
if (-not $engine) { exit 1 }
foreach ($imagePath in $args) {
  $file = Await-WinRt ([Windows.Storage.StorageFile]::GetFileFromPathAsync($imagePath)) ([Windows.Storage.StorageFile])
  $stream = Await-WinRt ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
  $decoder = Await-WinRt ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
  $bitmap = Await-WinRt ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
  $result = Await-WinRt ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
  Write-Output $result.Text
  Write-Output ''
}
`;

function commandText(stdout: Buffer | string | null | undefined, status: number | null): string {
  if (status !== 0 || stdout == null) return '';
  const raw = Buffer.isBuffer(stdout) ? stdout : Buffer.from(stdout);
  const text = raw.includes(0) ? raw.toString('utf16le') : raw.toString('utf8');
  return text.split(String.fromCharCode(0)).join('').replace(/[ \t]+\n/g, '\n').trim();
}

function enough(text: string): boolean {
  return text.replace(/[^0-9A-Za-z]+/g, '').length >= 12;
}

function windowsOcr(files: readonly string[]): string {
  const script = path.join(os.tmpdir(), 'kassis-adk-ocr.ps1');
  fs.writeFileSync(script, SCRIPT, 'utf8');
  const result = spawnSync(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', script, ...files],
    { timeout: 90_000, windowsHide: true }
  );
  return commandText(result.stdout, result.status);
}

function tesseractOcr(files: readonly string[]): string {
  const parts: string[] = [];
  for (const file of files) {
    const result = spawnSync('tesseract', [file, 'stdout', '-l', 'eng'], {
      timeout: 60_000,
      windowsHide: true,
    });
    const text = commandText(result.stdout, result.status);
    if (text) parts.push(text);
  }
  return parts.join('\n').trim();
}

export function ocrPageImages(images: readonly Uint8Array[]): string {
  if (images.length === 0) return '';
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'kassis-brd-'));
  try {
    const files = images.slice(0, 8).map((image, index) => {
      const file = path.join(folder, `${index}.jpg`);
      fs.writeFileSync(file, image);
      return file;
    });
    const text = process.platform === 'win32' ? windowsOcr(files) : '';
    const read = enough(text) ? text : tesseractOcr(files);
    return enough(read) ? read : '';
  } catch {
    return '';
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
}
