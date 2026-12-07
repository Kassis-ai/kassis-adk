/**
 * Caret hostApi ranges. Same comparison the host uses when a manifest says
 * `^1.0.0` (accepted by 1.x) or `^9.0.0` (refused by a 1.x host).
 */

/**
 * @typedef {object} SemVer
 * @property {number} major
 * @property {number} minor
 * @property {number} patch
 */

/**
 * @param {string} text
 * @returns {SemVer | null}
 */
export function parseHostApiVersion(text) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(text.trim());
  if (!match?.[1] || !match[2] || !match[3]) return null;
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]) };
}

/**
 * True when `version` is inside a `^major.minor.patch` manifest range.
 * A range that is not ^x.y.z, or a version that is not x.y.z, is false.
 * @param {string} range
 * @param {string} version
 * @returns {boolean}
 */
export function hostApiRangeAccepts(range, version) {
  const host = parseHostApiVersion(version);
  const caret = /^\^(\d+)\.(\d+)\.(\d+)$/.exec(range.trim());
  if (!host || !caret?.[1] || !caret[2] || !caret[3]) return false;
  const floor = {
    major: Number(caret[1]),
    minor: Number(caret[2]),
    patch: Number(caret[3]),
  };
  if (host.major !== floor.major) return false;
  if (floor.major === 0 && host.minor !== floor.minor) return false;
  if (host.minor < floor.minor) return false;
  if (host.minor === floor.minor && host.patch < floor.patch) return false;
  return true;
}
