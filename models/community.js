/**
 * Community.
 * Fields: id, name, city, operator, tags, summary, highlights, detail,
 * address, policy, contact.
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
    detail: raw.detail || '',
    address: raw.address || '',
    policy: raw.policy || '',
    contact: raw.contact || ''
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

function listNewest() {
  const all = list();
  all.sort(function (a, b) { return b.id - a.id; });
  return all;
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
  const address = entity.address || t.address_pending;
  const policy = entity.policy || t.policy_fallback;
  const sections = [
    { key: 'highlights', title: t.section_highlights, body: entity.highlights || '', map: false },
    { key: 'detail', title: t.section_detail, body: entity.detail || entity.summary || '', map: false },
    {
      key: 'location',
      title: t.section_location,
      body: joinMeta([labels.cityLabel(entity.city, t), address]),
      map: true
    },
    { key: 'policy', title: t.section_policy, body: policy, map: false }
  ];
  return {
    template: 'community',
    kind: 'community',
    id: entity.id,
    favoriteKey: favoriteKeyOf(entity.id),
    title: entity.name,
    cover: covers.forId(entity.id),
    content: entity.detail || entity.summary,
    tags: entity.tags.slice(),
    metas: [],
    sections: sections,
    contact: entity.contact || '',
    showSignup: false,
    favored: !!favored,
    actions: [
      { id: 'guide', label: t.guide },
      { id: 'delegate', label: t.delegate }
    ]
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
  listNewest: listNewest,
  favoriteKeyOf: favoriteKeyOf,
  toListCard: toListCard,
  toDetail: toDetail,
  toFavoriteRow: toFavoriteRow
};
