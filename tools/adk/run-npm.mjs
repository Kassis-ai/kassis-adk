/**
 * Runs npm by executing its cli script with node. Spawning npm.cmd on Windows
 * fails with EINVAL, and a shell would split paths that contain spaces.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function npmInvocation() {
  const fromEnv = process.env.npm_execpath;
  if (fromEnv && fs.existsSync(fromEnv)) return { command: process.execPath, prefix: [fromEnv] };
  const lookup = spawnSync(process.platform === 'win32' ? 'where.exe' : 'which', ['npm'], {
    encoding: 'utf8',
    windowsHide: true,
  });
  const hit = (lookup.stdout ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length > 0 && fs.existsSync(line));
  if (hit) {
    const sibling = path.join(path.dirname(hit), 'node_modules', 'npm', 'bin', 'npm-cli.js');
    if (fs.existsSync(sibling)) return { command: process.execPath, prefix: [sibling] };
    if (!hit.endsWith('.cmd') && !hit.endsWith('.ps1')) return { command: hit, prefix: [] };
  }
  const beside = path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');
  if (fs.existsSync(beside)) return { command: process.execPath, prefix: [beside] };
  throw new Error('npm was not found on PATH or next to node');
}

/**
 * @param {string[]} args
 * @param {string} cwd
 * @param {'pipe' | 'inherit'} [stdio]
 * @param {Record<string, string | undefined>} [env]
 * @returns {string}
 */
export function runNpm(args, cwd, stdio = 'pipe', env) {
  const npm = npmInvocation();
  const result = spawnSync(npm.command, [...npm.prefix, ...args], {
    cwd,
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 32 * 1024 * 1024,
    stdio,
    env: env ? { ...process.env, ...env } : process.env,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const detail = stdio === 'pipe' ? `${result.stdout ?? ''}\n${result.stderr ?? ''}`.trim() : '';
    throw new Error(
      `npm ${args.join(' ')} failed (${result.status ?? 'signal'})${detail ? `\n${detail}` : ''}`
    );
  }
  return result.stdout ?? '';
}
