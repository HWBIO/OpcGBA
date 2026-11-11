/**
 * A home-feed entry points at one typed entity.
 * It does not copy that entity's fields into a shared record.
 */
const favoriteKey = require('./favorite-key');

function wrap(kind, entity) {
  if (!favoriteKey.isKind(kind)) {
    throw new Error('Unknown feed kind: ' + kind);
  }
  if (!entity || entity.id === undefined || entity.id === null) {
    throw new Error('Feed entity requires an id');
  }
  return {
    kind: kind,
    id: entity.id,
    entity: entity,
    favoriteKey: favoriteKey.build(kind, entity.id)
  };
}

module.exports = {
  wrap: wrap
};
