/**
 * The migration scaffold owns a table. Check then requires a real onDelete
 * (KADK-731) and a table note (KADK-312). The clean room fills both before
 * build, the way an addon author does after scaffold.
 */
import fs from 'node:fs';
import path from 'node:path';

const WHY = 'A scaffolded widget row is not a core party, case, or document.';

/**
 * @param {string} addonDir
 */
export function fillOwnedTableContract(addonDir) {
  const manifestPath = path.join(addonDir, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const tables = Array.isArray(manifest?.database?.ownedTables) ? manifest.database.ownedTables : [];
  const owned = tables.filter((table) => typeof table === 'string' && table.length > 0);
  if (owned.length === 0) return;
  const database = manifest.database;
  const notes = Array.isArray(database.tableNotes) ? database.tableNotes : [];
  const noted = new Set(
    notes
      .filter((note) => note && typeof note.table === 'string')
      .map((note) => note.table.toLowerCase())
  );
  for (const table of owned) {
    if (noted.has(table.toLowerCase())) continue;
    notes.push({ table, notCoreRecord: 'widget row', why: WHY });
  }
  database.tableNotes = notes;
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  const serverDir = path.join(addonDir, 'src', 'server');
  fs.mkdirSync(serverDir, { recursive: true });
  const handler = path.join(serverDir, 'deleteOwned.ts');
  if (!fs.existsSync(handler)) {
    fs.writeFileSync(
      handler,
      `export const onDelete = async (recordId: string): Promise<void> => {
  const id = recordId.trim();
  if (id.length === 0) return;
};
`
    );
  }
}
