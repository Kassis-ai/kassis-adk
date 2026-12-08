/**
 * A Kassis user API key (kpk_…) is not a login JWT.
 * The site reads it from x-kassis-api-key. A JWT stays on Authorization.
 *
 * @param {string} token
 * @returns {Record<string, string>}
 */
export function instanceAuthHeaders(token) {
  if (typeof token === 'string' && token.startsWith('kpk_')) {
    return { 'x-kassis-api-key': token };
  }
  return { Authorization: `Bearer ${token}` };
}
