/**
 * News / policy.
 * Fields: id, title, city, category (政策|资讯), source, summary, content.
 * Favorite key: news:{id}
 */
const records = require('../data/news');
const covers = require('../utils/covers');
const { joinMeta } = require('../utils/text');
const favoriteKey = require('./favorite-key');
const labels = require('../locale/labels');

function create(raw) {
  return {
    id: raw.id,
    title: raw.title,
    city: raw.city,
    category: raw.category,
    source: raw.source || '',
    summary: raw.summary || '',
    content: raw.content || '',
    img: raw.img || covers.forId(raw.id)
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
  return favoriteKey.build('news', id);
}

function baseCard(entity, favored) {
  return {
    kind: 'news',
    id: entity.id,
    favoriteKey: favoriteKeyOf(entity.id),
    title: entity.title,
    cover: entity.img,
    description: entity.summary,
    extra: '',
    tags: [],
    favored: !!favored,
    jobBadge: '',
    jobBadgeLabel: '',
    chips: []
  };
}

function toFeedCard(entity, t, favored) {
  const card = baseCard(entity, favored);
  card.layout = 'cover';
  card.meta = joinMeta([labels.cityLabel(entity.city, t) || t.nationwide, t.filter_news]);
  return card;
}

function toListCard(entity, t, favored) {
  const card = baseCard(entity, favored);
  card.layout = 'cover';
  card.meta = joinMeta([
    labels.cityLabel(entity.city, t),
    labels.newsCategoryLabel(entity.category, t),
    entity.source
  ]);
  return card;
}

function toDetail(entity, t, favored) {
  const metas = [];
  if (entity.source) {
    metas.push({ label: t.source, value: entity.source, cert: '', jobBadge: '' });
  }
  return {
    kind: 'news',
    id: entity.id,
    favoriteKey: favoriteKeyOf(entity.id),
    title: entity.title,
    cover: entity.img,
    content: entity.content || entity.summary,
    tags: [],
    metas: metas,
    showSignup: false,
    favored: !!favored
  };
}

function toFavoriteRow(entity, t) {
  return {
    kind: 'news',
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
  toFeedCard: toFeedCard,
  toListCard: toListCard,
  toDetail: toDetail,
  toFavoriteRow: toFavoriteRow
};
