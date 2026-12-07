/**
 * @param {string} text
 * @returns {{ major: number, minor: number, patch: number } | null}
 */
function parseVersion(text) {
  const match = /^(\d+)\.(\d+)\.(\d+)/.exec(text);
  if (!match) return null;
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]) };
}

/**
 * True when a host's advertised version is inside a caret range such as ^1.0.0.
 * @param {string} range
 * @param {string} versionText
 */
export function hostApiSatisfies(range, versionText) {
  const version = parseVersion(versionText);
  const caret = /^\^(\d+)\.(\d+)\.(\d+)$/.exec(range);
  if (!version || !caret) return false;
  const major = Number(caret[1]);
  const minor = Number(caret[2]);
  const patch = Number(caret[3]);
  if (version.major !== major) return false;
  if (version.minor < minor) return false;
  if (version.minor === minor && version.patch < patch) return false;
  return true;
}
