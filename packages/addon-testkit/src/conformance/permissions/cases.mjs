import { conformanceCase } from '../result.mjs';

/** @param {{ catalog: { status: number, parsed: unknown } }} snapshot */
export function permissionAreaCases(snapshot) {
  const body = snapshot.catalog.parsed;
  const facades =
    body && typeof body === 'object' && Array.isArray(body.facades) ? body.facades : [];
  const namespaces =
    body && typeof body === 'object' && Array.isArray(body.reservedPermissionNamespaces)
      ? body.reservedPermissionNamespaces
      : [];
  const badFacade = facades.filter(
    (row) => !row || typeof row !== 'object' || !('permission' in row) || (row.permission !== null && typeof row.permission !== 'string')
  );
  const namespacesOk =
    namespaces.length > 0 && namespaces.every((name) => typeof name === 'string' && name.length > 0);
  return [
    conformanceCase(
      'permissions.facades',
      snapshot.catalog.status === 200 && facades.length > 0 && badFacade.length === 0,
      badFacade.length === 0
        ? `${facades.length} facades name a permission`
        : `${badFacade.length} facades omit permission`
    ),
    conformanceCase(
      'permissions.namespaces',
      snapshot.catalog.status === 200 && namespacesOk,
      namespacesOk ? `${namespaces.length} reserved permission namespaces` : 'reservedPermissionNamespaces is empty'
    ),
  ];
}
