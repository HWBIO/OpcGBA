/**
 * Job.
 * Fields: id, title, city, budget, field, deadline, employer, tags, summary, detail,
 * employmentType (part|full), employerCredential (verified|deposit), email, phone.
 * Favorite key: job:{id}
 *
 * When a record does not set employmentType, even ids are part-time and odd ids
 * are full-time. Employer credential follows the same even/odd split:
 * even = verified, odd = deposit paid.
 * The detail company card always shows 已交保证金, matching the demo.
 */
const records = require('../data/jobs');
const covers = require('../utils/covers');
const { joinMeta } = require('../utils/text');
const favoriteKey = require('./favorite-key');
const labels = require('../locale/labels');

function employmentTypeOf(raw) {
  const value = raw.employmentType || raw.jobType || raw.type || '';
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
    employerCredential: credentialOf(raw),
    email: raw.email || '',
    phone: raw.phone || ''
  };
}

function splitJd(text) {
  const source = text || '';
  if (!source.trim()) return [];
  const lines = source.split(/\n/);
  const sections = [];
  const plain = [];
  function flushPlain() {
    if (!plain.length) return;
    const body = plain.join('\n').trim();
    plain.length = 0;
    if (body) sections.push({ key: 'body', body: body });
  }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    let key = '';
    let body = line;
    if (line.indexOf('职责') >= 0 || line.indexOf('Responsible') >= 0) {
      key = 'duty';
      body = line.replace(/职责：|职责:/, '');
    } else if (line.indexOf('资历') >= 0) {
      key = 'qual';
      body = line.replace(/资历：|资历:/, '');
    } else if (line.indexOf('待遇') >= 0) {
      key = 'pay';
      body = line.replace(/待遇：|待遇:/, '');
    } else if (line.indexOf('申请') >= 0) {
      key = 'apply';
      body = line.replace(/申请：|申请:/, '');
    }
    if (key) {
      flushPlain();
      sections.push({ key: key, body: body });
    } else if (line.trim()) {
      plain.push(line);
    }
  }
  flushPlain();
  return sections.length ? sections : [{ key: 'body', body: source }];
}

function jdTitle(key, t) {
  if (key === 'duty') return t.jd_duty;
  if (key === 'qual') return t.jd_qual;
  if (key === 'pay') return t.jd_pay;
  if (key === 'apply') return t.jd_apply;
  return '';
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

function listForBoard(city) {
  const all = listByCity(city);
  all.sort(function (a, b) {
    const aFull = a.employmentType === 'full' ? 0 : 1;
    const bFull = b.employmentType === 'full' ? 0 : 1;
    if (aFull !== bFull) return aFull - bFull;
    const aHK = a.city === '香港' ? 0 : 1;
    const bHK = b.city === '香港' ? 0 : 1;
    if (aHK !== bHK) return aHK - bHK;
    return Number(a.id) - Number(b.id);
  });
  return all;
}

function favoriteKeyOf(id) {
  return favoriteKey.build('job', id);
}

function badgeLabel(entity, t) {
  return entity.employmentType === 'part' ? t.part : t.full;
}

function toFeedCard(entity, t, favored) {
  return {
    kind: 'job',
    id: entity.id,
    favoriteKey: favoriteKeyOf(entity.id),
    layout: 'job',
    title: entity.title,
    cover: '',
    meta: joinMeta([entity.budget, entity.deadline ? t.deadline_prefix + entity.deadline : '']),
    description: entity.employer,
    extra: '',
    tags: [],
    favored: !!favored,
    jobBadge: entity.employmentType,
    jobBadgeLabel: badgeLabel(entity, t),
    chips: [],
    facts: []
  };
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
  if (entity.deadline) {
    metas.push({ label: t.deadline, value: entity.deadline, cert: '', jobBadge: '' });
  }
  const parsed = splitJd(entity.detail || entity.summary);
  const jd = [];
  for (let i = 0; i < parsed.length; i++) {
    jd.push({
      key: parsed[i].key,
      title: jdTitle(parsed[i].key, t),
      body: parsed[i].body
    });
  }
  const company = entity.employer
    ? {
      initial: entity.employer.charAt(0),
      name: entity.employer,
      field: entity.field || t.industry_default,
      city: entity.city,
      cityLabel: labels.cityLabel(entity.city, t),
      employmentType: entity.employmentType,
      employmentLabel: badgeLabel(entity, t),
      depositLabel: t.cert_deposit
    }
    : null;
  return {
    template: 'job',
    kind: 'job',
    id: entity.id,
    favoriteKey: favoriteKeyOf(entity.id),
    title: entity.title,
    cover: covers.forId(entity.id),
    content: entity.detail || entity.summary,
    tags: entity.tags.slice(),
    metas: metas,
    company: company,
    jd: jd,
    deadline: entity.deadline,
    email: entity.email,
    phone: entity.phone,
    showSignup: false,
    favored: !!favored,
    actions: [
      { id: 'fav', label: favored ? t.saved : t.favorite },
      { id: 'apply', label: t.apply }
    ]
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
  listForBoard: listForBoard,
  favoriteKeyOf: favoriteKeyOf,
  toFeedCard: toFeedCard,
  toListCard: toListCard,
  toDetail: toDetail,
  toFavoriteRow: toFavoriteRow
};
