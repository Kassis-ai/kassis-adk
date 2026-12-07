/**
 * @param {string} html
 * @returns {Record<string, string> | null}
 */
export function readImportMap(html) {
  const match = /<script type="importmap">([\s\S]*?)<\/script>/.exec(html);
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[1]);
    if (!parsed || typeof parsed !== 'object' || !parsed.imports || typeof parsed.imports !== 'object') {
      return null;
    }
    /** @type {Record<string, string>} */
    const imports = {};
    for (const [name, target] of Object.entries(parsed.imports)) {
      if (typeof target === 'string') imports[name] = target;
    }
    return imports;
  } catch {
    return null;
  }
}
