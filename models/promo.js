/**
 * Home-feed promo. Separate from news, activity, community, and job.
 * The FBTI card is the only record. Opening it goes to a placeholder page.
 */
const records = require('../data/promos');
const favoriteKey = require('./favorite-key');

function create(raw) {
  return {
    id: raw.id,
    title: raw.title,
    summary: raw.summary || ''
  };
}

function list() {
  const out = [];
  for (let i = 0; i < records.length; i++) out.push(create(records[i]));
  return out;
}

function getById(id) {
  for (let i = 0; i < records.length; i++) {
    if (String(records[i].id) === String(id)) return create(records[i]);
  }
  return null;
}

function favoriteKeyOf(id) {
  return favoriteKey.build('promo', id);
}

function toCard(entity, t, favored) {
  return {
    kind: 'promo',
    id: entity.id,
    favoriteKey: favoriteKeyOf(entity.id),
    layout: 'text',
    title: entity.title,
    cover: '',
    meta: t.nationwide + ' · ' + t.other,
    description: entity.summary,
    extra: '',
    tags: [],
    favored: !!favored,
    jobBadge: '',
    jobBadgeLabel: '',
    chips: []
  };
}

module.exports = {
  list: list,
  getById: getById,
  favoriteKeyOf: favoriteKeyOf,
  toCard: toCard
};
