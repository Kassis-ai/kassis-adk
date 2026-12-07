/**
 * Pre-publish checks for each kit package: publint and are-the-types-wrong.
 * The type check uses the esm-only profile because these packages publish ESM.
 */
import { runNpm } from '../adk/airgap-bundle.mjs';

/**
 * @param {{ name: string, dir: string }[]} packages
 */
export function checkKitPackages(packages) {
  for (const pkg of packages) {
    process.stdout.write(`publint ${pkg.name}\n`);
    runNpm(['exec', '--yes', '--', 'publint'], pkg.dir, 'inherit');
    process.stdout.write(`are-the-types-wrong ${pkg.name}\n`);
    runNpm(
      ['exec', '--yes', '--', '@arethetypeswrong/cli', '--pack', '.', '--profile', 'esm-only'],
      pkg.dir,
      'inherit'
    );
  }
}
