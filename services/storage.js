/**
 * One local document for this prototype.
 * Sections stay separate: locale, session, favorites by content kind.
 */
const profileModel = require('../models/profile');

const KEY = 'opc_gba_prototype_v1';
const FAVORITE_KINDS = ['news', 'activity', 'community', 'job', 'promo'];

let memory = null;

function emptyFavorites() {
  return {
    news: [],
    activity: [],
    community: [],
    job: [],
    promo: []
  };
}

function emptyDoc() {
  return {
    version: 1,
    locale: 'zh-CN',
    session: {
      isLoggedIn: false,
      profile: profileModel.createDefault()
    },
    favorites: emptyFavorites()
  };
}

function asId(kind, value) {
  if (kind === 'promo' && String(value) === 'fbti') return 'fbti';
  const n = Number(value);
  return isFinite(n) ? n : null;
}

function normalizeFavorites(raw) {
  const out = emptyFavorites();
  const source = raw && typeof raw === 'object' ? raw : {};
  for (let i = 0; i < FAVORITE_KINDS.length; i++) {
    const kind = FAVORITE_KINDS[i];
    const bucket = Array.isArray(source[kind]) ? source[kind] : [];
    for (let j = 0; j < bucket.length; j++) {
      const id = asId(kind, bucket[j]);
      if (id === null) continue;
      const exists = out[kind].some(function (item) { return String(item) === String(id); });
      if (!exists) out[kind].push(id);
    }
  }
  return out;
}

function normalizeProfile(raw) {
  const base = profileModel.createDefault();
  if (!raw || typeof raw !== 'object') return base;
  if (typeof raw.nickname === 'string' && raw.nickname.trim()) {
    base.nickname = raw.nickname.trim().slice(0, 32);
  }
  if (typeof raw.phone === 'string' && raw.phone) base.phone = raw.phone;
  if (typeof raw.city === 'string' && raw.city) base.city = raw.city;
  base.interests = profileModel.normalizeInterests(raw.interests);
  const verification = raw.verification && typeof raw.verification === 'object' ? raw.verification : {};
  base.verification.status = profileModel.statusOf({ verification: verification });
  base.verification.realName = typeof verification.realName === 'string' ? verification.realName : '';
  base.verification.idNumber = typeof verification.idNumber === 'string' ? verification.idNumber : '';
  base.verification.idType = profileModel.normalizeIdType(verification.idType);
  base.verification.idPhoto = typeof verification.idPhoto === 'string' ? verification.idPhoto : '';
  base.verification.idUploaded = !!verification.idUploaded;
  base.verification.pendingAt = Number(verification.pendingAt) || 0;
  const enterprise = raw.enterprise && typeof raw.enterprise === 'object' ? raw.enterprise : {};
  base.enterprise.status = profileModel.enterpriseStatusOf({ enterprise: enterprise });
  base.enterprise.docType = profileModel.normalizeOrgType(enterprise.docType);
  base.enterprise.phone = typeof enterprise.phone === 'string' ? enterprise.phone : '';
  base.enterprise.email = typeof enterprise.email === 'string' ? enterprise.email : '';
  return base;
}

function normalize(raw) {
  const doc = emptyDoc();
  if (!raw || typeof raw !== 'object') return doc;
  if (raw.locale === 'en' || raw.locale === 'zh-TW' || raw.locale === 'zh-CN') {
    doc.locale = raw.locale;
  }
  if (raw.session && typeof raw.session === 'object') {
    doc.session.isLoggedIn = !!raw.session.isLoggedIn;
    doc.session.profile = normalizeProfile(raw.session.profile);
  }
  doc.favorites = normalizeFavorites(raw.favorites);
  return doc;
}

function init() {
  let saved = null;
  try {
    saved = wx.getStorageSync(KEY);
  } catch (err) {
    saved = null;
  }
  memory = normalize(saved);
  return memory;
}

function read() {
  if (!memory) init();
  return memory;
}

function write(doc) {
  memory = doc;
  try {
    wx.setStorageSync(KEY, doc);
  } catch (err) {}
  return memory;
}

function update(mutator) {
  const doc = read();
  mutator(doc);
  return write(doc);
}

module.exports = {
  KEY: KEY,
  init: init,
  read: read,
  write: write,
  update: update
};
