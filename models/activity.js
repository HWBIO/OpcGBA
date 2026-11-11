/**
 * Activity.
 * Fields: id, title, city, time, location, fee, summary, content.
 * Optional img replaces the shared photo. Optional tags are status labels.
 * Favorite key: activity:{id}
 * Free signup is a local confirmation. This prototype does not take payment.
 */
const records = require('../data/activities');
const covers = require('../utils/covers');
const favoriteKey = require('./favorite-key');
const labels = require('../locale/labels');

function create(raw) {
  const tags = [];
  const sourceTags = raw.tags || [];
  for (let i = 0; i < sourceTags.length; i++) tags.push(sourceTags[i]);
  return {
    id: raw.id,
    title: raw.title,
    city: raw.city,
    time: raw.time || '',
    location: raw.location || '',
    fee: raw.fee || '',
    summary: raw.summary || '',
    content: raw.content || '',
    img: raw.img || '',
    tags: tags
  };
}

function coverOf(entity) {
  if (entity.img) return entity.img;
  return covers.forId(entity.id);
}

function chipsOf(entity, t) {
  const chips = [
    { key: 'kind', text: t.activity },
    { key: 'city', text: labels.cityLabel(entity.city, t) }
  ];
  const tags = entity.tags || [];
  for (let i = 0; i < tags.length; i++) {
    if (!tags[i] || tags[i] === entity.city) continue;
    chips.push({ key: 'tag' + i, text: tags[i] });
  }
  return chips;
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
  return favoriteKey.build('activity', id);
}

function isFree(entity) {
  return entity.fee === '免费';
}

function factsOf(entity, t) {
  return [
    { label: t.time, value: entity.time },
    { label: t.location, value: entity.location },
    { label: t.fee, value: entity.fee }
  ];
}

function toListCard(entity, t, favored) {
  return {
    kind: 'activity',
    id: entity.id,
    favoriteKey: favoriteKeyOf(entity.id),
    layout: 'horizontal',
    title: entity.title,
    cover: coverOf(entity),
    meta: '',
    description: entity.summary,
    extra: '',
    tags: entity.tags || [],
    favored: !!favored,
    jobBadge: '',
    jobBadgeLabel: '',
    chips: chipsOf(entity, t),
    facts: factsOf(entity, t)
  };
}

function toDetail(entity, t, favored) {
  const metas = [];
  if (entity.time) metas.push({ label: t.time, value: entity.time, cert: '', jobBadge: '' });
  if (entity.location) metas.push({ label: t.location, value: entity.location, cert: '', jobBadge: '' });
  if (entity.fee) metas.push({ label: t.fee, value: entity.fee, cert: '', jobBadge: '' });
  return {
    template: 'activity',
    kind: 'activity',
    id: entity.id,
    favoriteKey: favoriteKeyOf(entity.id),
    title: entity.title,
    cover: coverOf(entity),
    content: entity.content || entity.summary,
    tags: entity.tags || [],
    metas: metas,
    facts: factsOf(entity, t),
    showSignup: isFree(entity),
    favored: !!favored,
    actions: [
      { id: 'fav', label: favored ? t.saved : t.favorite },
      { id: 'signup', label: t.signup_action }
    ]
  };
}

function toFavoriteRow(entity, t) {
  return {
    kind: 'activity',
    id: entity.id,
    title: entity.title,
    subtitle: labels.cityLabel(entity.city, t)
  };
}

module.exports = {
  list: list,
  getById: getById,
  listByCity: listByCity,
  favoriteKeyOf: favoriteKeyOf,
  isFree: isFree,
  toListCard: toListCard,
  toDetail: toDetail,
  toFavoriteRow: toFavoriteRow
};
