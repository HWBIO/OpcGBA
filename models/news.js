/**
 * News / policy.
 * Fields: id, title, city, articleType (访谈|新闻|特稿), source, summary, content, img.
 * Optional date, video {src, poster}, and figures [{src, caption}].
 * articleType is an enum on this model only. It is not a tag and not a subcategory tree.
 * Favorite key: news:{id}
 */
const records = require('../data/news');
const covers = require('../utils/covers');
const { joinMeta } = require('../utils/text');
const favoriteKey = require('./favorite-key');
const labels = require('../locale/labels');

const ARTICLE_TYPES = ['访谈', '新闻', '特稿'];

function articleTypeOf(raw) {
  if (ARTICLE_TYPES.indexOf(raw.articleType) >= 0) return raw.articleType;
  return '新闻';
}

function figuresOf(raw) {
  const out = [];
  const list = raw.figures || [];
  for (let i = 0; i < list.length; i++) {
    if (!list[i] || !list[i].src) continue;
    out.push({ src: list[i].src, caption: list[i].caption || '' });
  }
  return out;
}

function videoOf(raw) {
  if (!raw.video || !raw.video.src) return null;
  return {
    src: raw.video.src,
    poster: raw.video.poster || ''
  };
}

function create(raw) {
  return {
    id: raw.id,
    title: raw.title,
    city: raw.city,
    articleType: articleTypeOf(raw),
    source: raw.source || '',
    date: raw.date || '',
    summary: raw.summary || '',
    content: raw.content || '',
    img: raw.img || covers.forId(raw.id),
    video: videoOf(raw),
    figures: figuresOf(raw)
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

function listByType(articleType) {
  const all = list();
  const out = [];
  for (let i = 0; i < all.length; i++) {
    if (all[i].articleType === articleType) out.push(all[i]);
  }
  return out;
}

function favoriteKeyOf(id) {
  return favoriteKey.build('news', id);
}

function sourceText(entity, t) {
  return entity.source ? t.source + entity.source : '';
}

function typeText(entity, t) {
  return t.article_type + labels.articleTypeLabel(entity.articleType, t);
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
    chips: [],
    facts: []
  };
}

function toFeedCard(entity, t, favored) {
  const card = baseCard(entity, favored);
  card.layout = 'cover';
  card.meta = joinMeta([sourceText(entity, t), typeText(entity, t)]);
  return card;
}

function toListCard(entity, t, favored) {
  const card = baseCard(entity, favored);
  card.layout = 'cover';
  card.meta = joinMeta([
    labels.cityLabel(entity.city, t),
    sourceText(entity, t),
    typeText(entity, t)
  ]);
  return card;
}

function toDetail(entity, t, favored) {
  const metas = [];
  if (entity.source) metas.push({ label: t.source, value: entity.source, cert: '', jobBadge: '' });
  metas.push({ label: t.article_type, value: labels.articleTypeLabel(entity.articleType, t), cert: '', jobBadge: '' });
  if (entity.date) metas.push({ label: t.published, value: entity.date, cert: '', jobBadge: '' });
  return {
    template: 'news',
    kind: 'news',
    id: entity.id,
    favoriteKey: favoriteKeyOf(entity.id),
    title: entity.title,
    cover: entity.img,
    hideCover: !!(entity.video && entity.video.src),
    video: entity.video,
    figures: entity.figures,
    content: entity.content || entity.summary,
    tags: [],
    metas: metas,
    showSignup: false,
    favored: !!favored,
    actions: [
      { id: 'fav', label: favored ? t.saved : t.favorite },
      { id: 'share', label: t.share }
    ]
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
  ARTICLE_TYPES: ARTICLE_TYPES,
  list: list,
  getById: getById,
  listByCity: listByCity,
  listByType: listByType,
  favoriteKeyOf: favoriteKeyOf,
  toFeedCard: toFeedCard,
  toListCard: toListCard,
  toDetail: toDetail,
  toFavoriteRow: toFavoriteRow
};
