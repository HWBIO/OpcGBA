/**
 * Community.
 * Fields: id, name, city, operator, tags, summary, highlights, detail.
 * Favorite key: community:{id}
 */
const records = require('../data/communities');
const covers = require('../utils/covers');
const { joinMeta } = require('../utils/text');
const favoriteKey = require('./favorite-key');
const labels = require('../locale/labels');

function create(raw) {
  return {
    id: raw.id,
    name: raw.name,
    city: raw.city,
    operator: raw.operator || '',
    tags: raw.tags ? raw.tags.slice() : [],
    summary: raw.summary || '',
    highlights: raw.highlights || '',
    detail: raw.detail || ''
  };
}

function list() {
  const out = [];
  for (let i = 0; i < records.length; i++) out.push(create(records[i]));
  return out;
}

function getById(id) {
  const n = Number(id);
  for (let i = 0; i < records.length; i++) {
    if (Number(records[i].id) === n) return create(records[i]);
  }
  return null;
}

function listByCity(city) {
  const all = list();
  if (!city || city === '全部') return all;
  const out = [];
  for (let i = 0; i < all.length; i++) {
    if (all[i].city === city) out.push(all[i]);
  }
  return out;
}

function favoriteKeyOf(id) {
  return favoriteKey.build('community', id);
}

function toListCard(entity, t, favored) {
  return {
    kind: 'community',
    id: entity.id,
    favoriteKey: favoriteKeyOf(entity.id),
    layout: 'text',
    title: entity.name,
    cover: '',
    meta: joinMeta([labels.cityLabel(entity.city, t), entity.operator]),
    description: entity.summary,
    extra: '',
    tags: entity.tags.slice(),
    favored: !!favored,
    jobBadge: '',
    jobBadgeLabel: '',
    chips: []
  };
}

function toDetail(entity, t, favored) {
  const metas = [];
  if (entity.operator) metas.push({ label: t.operator, value: entity.operator, cert: '', jobBadge: '' });
  if (entity.highlights) metas.push({ label: t.highlights, value: entity.highlights, cert: '', jobBadge: '' });
  return {
    kind: 'community',
    id: entity.id,
    favoriteKey: favoriteKeyOf(entity.id),
    title: entity.name,
    cover: covers.forId(entity.id),
    content: entity.detail || entity.summary,
    tags: entity.tags.slice(),
    metas: metas,
    showSignup: false,
    favored: !!favored
  };
}

function toFavoriteRow(entity, t) {
  return {
    kind: 'community',
    id: entity.id,
    title: entity.name,
    subtitle: labels.cityLabel(entity.city, t)
  };
}

module.exports = {
  list: list,
  getById: getById,
  listByCity: listByCity,
  favoriteKeyOf: favoriteKeyOf,
  toListCard: toListCard,
  toDetail: toDetail,
  toFavoriteRow: toFavoriteRow
};
