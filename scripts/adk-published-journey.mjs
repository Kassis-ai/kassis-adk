// Run in a separate job without publishing credentials or the private lab token.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { runNpm } from '../tools/adk/run-npm.mjs';
import { devhostImage, whenDevhostPublished } from './adk-clean-room-devhost.mjs';
import { runPackagedDevhost } from './adk-clean-room-journey.mjs';

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'kassis-published-'));
const install = ['install', '--no-audit', '--no-fund', '--no-package-lock'];
try {
  await whenDevhostPublished(true);
  const config = path.join(work, 'docker');
  fs.mkdirSync(config);
  fs.writeFileSync(path.join(config, 'config.json'), '{"auths":{"unused.invalid":{}}}');
  execFileSync('docker', ['--config', config, 'pull', devhostImage()], {
    stdio: 'inherit',
  });
  fs.writeFileSync(path.join(work, 'package.json'), '{"private":true}');
  runNpm([...install, '@kassis/addon-cli@next'], work);
  const cli = path.join(work, 'node_modules', '@kassis', 'addon-cli');
  const version = JSON.parse(fs.readFileSync(path.join(cli, 'package.json'), 'utf8')).version;
  console.log('Published CLI', version);
  if (process.env.GITHUB_SHA && !version.endsWith('-next-' + process.env.GITHUB_SHA.slice(0, 12))) {
    throw new Error('npm next does not match the release commit');
  }
  const addon = path.join(work, 'addon');
  fs.mkdirSync(addon);
  /** @param {readonly string[]} args */
  function run(args) {
    const stdout = execFileSync(process.execPath, [path.join(cli, 'bin', 'kassis-addon.mjs'), ...args], {
      cwd: addon,
      encoding: 'utf8',
      windowsHide: true,
      env: {
        ...process.env,
        HOME: work,
        USERPROFILE: work,
        DOCKER_CONFIG: config,
      },
    });
    return { stdout };
  }
  run(['init', '--publisher=acme', '--id=published-preview', '--tier=2', '--rung=3', '--dir=' + addon]);
  runNpm(install, addon);
  run(['scaffold', '--kind=mcp-tool', '--name=ping', '--dir=' + addon]);
  run(['build']);
  await runPackagedDevhost(addon, run);
  console.log('Published addon health, UI modules and MCP ping passed');
} finally {
  fs.rmSync(work, { recursive: true, force: true });
}
