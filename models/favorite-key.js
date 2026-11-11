/**
 * Favorite identity is per content kind.
 * Keys look like "news:1" or "activity:101". They are not page-scoped.
 */
const KINDS = ['news', 'activity', 'community', 'job', 'promo'];

function isKind(kind) {
  return KINDS.indexOf(kind) >= 0;
}

function build(kind, id) {
  if (!isKind(kind)) {
    throw new Error('Unknown favorite kind: ' + kind);
  }
  return kind + ':' + id;
}

function parse(key) {
  if (!key || typeof key !== 'string') return null;
  const idx = key.indexOf(':');
  if (idx <= 0) return null;
  const kind = key.slice(0, idx);
  const rawId = key.slice(idx + 1);
  if (!isKind(kind) || rawId === '') return null;
  if (rawId === 'fbti') return { kind: kind, id: rawId };
  const id = Number(rawId);
  if (!isFinite(id)) return null;
  return { kind: kind, id: id };
}

module.exports = {
  KINDS: KINDS,
  isKind: isKind,
  build: build,
  parse: parse
};
