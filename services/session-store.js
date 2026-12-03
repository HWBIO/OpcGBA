/**
 * Mock WeChat login, profile, and identity check.
 * Nothing here calls a server, a payment API, or a real identity API.
 */
const storage = require('./storage');
const profileModel = require('../models/profile');

const REVIEW_MS = 5000;

function init() {
  return storage.init();
}

function getState() {
  const doc = storage.read();
  return {
    isLoggedIn: doc.session.isLoggedIn,
    profile: doc.session.profile
  };
}

function login() {
  storage.update(function (doc) {
    doc.session.isLoggedIn = true;
    if (!doc.session.profile || !doc.session.profile.phone) {
      doc.session.profile = profileModel.createDefault();
    }
  });
  return getState();
}

function logout() {
  storage.update(function (doc) {
    doc.session.isLoggedIn = false;
    doc.session.profile.verification.status = 'none';
    doc.session.profile.verification.pendingAt = 0;
    doc.session.profile.enterprise.status = 'none';
  });
  return getState();
}

function updateProfile(partial) {
  storage.update(function (doc) {
    const profile = doc.session.profile;
    if (typeof partial.nickname === 'string') {
      const nickname = partial.nickname.trim().slice(0, 32);
      if (nickname) profile.nickname = nickname;
    }
    if (typeof partial.city === 'string' && partial.city) profile.city = partial.city;
    if (partial.interests) profile.interests = profileModel.normalizeInterests(partial.interests);
  });
  return getState();
}

function submitVerification(partial) {
  storage.update(function (doc) {
    const verification = doc.session.profile.verification;
    verification.realName = (partial.realName || '').trim();
    verification.idNumber = (partial.idNumber || '').trim();
    verification.idType = profileModel.normalizeIdType(partial.idType);
    verification.idPhoto = partial.idPhoto || '';
    verification.idUploaded = true;
    verification.status = 'pending';
    verification.pendingAt = Date.now();
  });
  return getState();
}

function settleVerification() {
  const doc = storage.read();
  const verification = doc.session.profile.verification;
  if (!doc.session.isLoggedIn) return false;
  if (verification.status !== 'pending') return false;
  if (Date.now() - verification.pendingAt < REVIEW_MS) return false;
  verification.status = 'verified';
  verification.pendingAt = 0;
  storage.write(doc);
  return true;
}

function msUntilSettle() {
  const doc = storage.read();
  const verification = doc.session.profile.verification;
  if (!doc.session.isLoggedIn || verification.status !== 'pending') return -1;
  return Math.max(0, REVIEW_MS - (Date.now() - verification.pendingAt));
}

function submitEnterprise(partial) {
  storage.update(function (doc) {
    const enterprise = doc.session.profile.enterprise;
    enterprise.docType = profileModel.normalizeOrgType(partial.docType);
    enterprise.phone = (partial.phone || '').trim();
    enterprise.email = (partial.email || '').trim();
    enterprise.status = 'pending';
  });
  return getState();
}

function reviewEnterprise(result) {
  storage.update(function (doc) {
    const enterprise = doc.session.profile.enterprise;
    if (enterprise.status !== 'pending') return;
    enterprise.status = result === 'verified' ? 'verified' : 'failed';
  });
  return getState();
}

module.exports = {
  init: init,
  getState: getState,
  login: login,
  logout: logout,
  updateProfile: updateProfile,
  submitVerification: submitVerification,
  settleVerification: settleVerification,
  msUntilSettle: msUntilSettle,
  submitEnterprise: submitEnterprise,
  reviewEnterprise: reviewEnterprise
};
