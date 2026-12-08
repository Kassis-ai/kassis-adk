/**
 * Coverage of feature folders. A "unit" is one folder directly under a feature
 * root (packages/<name>, tools/<name>, templates/<name>, kassis-skills/<name>). A unit is mapped
 * only when every file in it is owned by some card. A card that owns a few
 * files of a big folder does not make the folder look mapped.
 */
import { asList, compile } from './lib.mjs';

export function listUnits(files, layersConfig) {
  const units = new Set();
  for (const root of layersConfig.featureRoots) {
    const prefix = `${root}/`;
    for (const f of files) {
      if (!f.startsWith(prefix)) continue;
      const rest = f.slice(prefix.length);
      const slash = rest.indexOf('/');
      if (slash > 0) units.add(`${root}/${rest.slice(0, slash)}`);
    }
  }
  return [...units].sort();
}

/** `owns` patterns; a leading `!` excludes files (so a facet card can take a folder out of its parent). */
export function ownsMatcher(owns) {
  const pats = asList(owns);
  const pos = pats.filter((p) => !p.startsWith('!')).map(compile);
  const neg = pats.filter((p) => p.startsWith('!')).map((p) => compile(p.slice(1)));
  return (file) => pos.some((re) => re.test(file)) && !neg.some((re) => re.test(file));
}

export function ownedBy(cards) {
  const owners = cards.map((c) => ({ id: c.data.id, test: ownsMatcher(c.data.owns) }));
  return (file) => owners.filter((o) => o.test(file)).map((o) => o.id);
}

/** Files in the unit that no card owns (empty means the unit is mapped). */
export function unownedFiles(unit, files, owners) {
  const prefix = `${unit}/`;
  return files.filter((f) => f.startsWith(prefix) && owners(f).length === 0);
}

export function findUnmappedUnits(files, cards, layersConfig) {
  const owners = ownedBy(cards);
  return listUnits(files, layersConfig).filter((u) => unownedFiles(u, files, owners).length > 0);
}
