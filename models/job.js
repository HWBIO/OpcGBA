/**
 * Job.
 * Fields: id, title, city, budget, field, deadline, employer, tags, summary, detail,
 * employmentType (part|full), employerCredential (verified|deposit).
 * Favorite key: job:{id}
 *
 * When a record does not set employmentType, even ids are part-time and odd ids
 * are full-time. Employer credential follows the same even/odd split:
 * even = verified, odd = deposit paid.
 */
const records = require('../data/jobs');
const covers = require('../utils/covers');
const { joinMeta } = require('../utils/text');
const favoriteKey = require('./favorite-key');
const labels = require('../locale/labels');

function employmentTypeOf(raw) {
  const value = raw.employmentType || raw.jobType || '';
  if (value === 'part' || value === '兼职') return 'part';
  if (value === 'full' || value === '全职') return 'full';
  return Number(raw.id) % 2 === 0 ? 'part' : 'full';
}

function credentialOf(raw) {
  const value = raw.employerCredential || raw.cert || '';
  if (value === 'verified' || value === '已认证') return 'verified';
  if (value === 'deposit' || value === '已交保证金') return 'deposit';
  return Number(raw.id) % 2 === 0 ? 'verified' : 'deposit';
}

function create(raw) {
  return {
    id: raw.id,
    title: raw.title,
    city: raw.city,
    budget: raw.budget || '',
    field: raw.field || '',
    deadline: raw.deadline || '',
    employer: raw.employer || '',
    tags: raw.tags ? raw.tags.slice() : [],
    summary: raw.summary || '',
    detail: raw.detail || '',
    employmentType: employmentTypeOf(raw),
    employerCredential: credentialOf(raw)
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
  return favoriteKey.build('job', id);
}

function badgeLabel(entity, t) {
  return entity.employmentType === 'part' ? t.part : t.full;
}

function toListCard(entity, t, favored) {
  return {
    kind: 'job',
    id: entity.id,
    favoriteKey: favoriteKeyOf(entity.id),
    layout: 'text',
    title: entity.title,
    cover: '',
    meta: joinMeta([labels.cityLabel(entity.city, t), entity.budget, entity.field]),
    description: entity.summary,
    extra: entity.deadline ? t.deadline_prefix + entity.deadline : '',
    tags: entity.tags.slice(),
    favored: !!favored,
    jobBadge: entity.employmentType,
    jobBadgeLabel: badgeLabel(entity, t),
    chips: []
  };
}

function toDetail(entity, t, favored) {
  const metas = [];
  if (entity.employer) {
    metas.push({
      label: t.employer,
      value: entity.employer,
      cert: entity.employerCredential,
      jobBadge: entity.employmentType
    });
  }
  if (entity.deadline) {
    metas.push({ label: t.deadline, value: entity.deadline, cert: '', jobBadge: '' });
  }
  return {
    kind: 'job',
    id: entity.id,
    favoriteKey: favoriteKeyOf(entity.id),
    title: entity.title,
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
    kind: 'job',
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
  toListCard: toListCard,
  toDetail: toDetail,
  toFavoriteRow: toFavoriteRow
};
