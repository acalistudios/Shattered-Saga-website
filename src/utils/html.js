const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Make text safe to place inside HTML, in content or a quoted attribute. */
export const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (ch) => ENTITIES[ch]);

/** A copy of plain data with every string, and every key, made safe for HTML. */
export function escapeDeep(value) {
  if (typeof value === 'string') return escapeHtml(value);
  if (Array.isArray(value)) return value.map(escapeDeep);
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [escapeHtml(k), escapeDeep(v)]));
  return value;
}
