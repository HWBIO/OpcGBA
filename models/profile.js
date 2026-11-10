/**
 * Signed-in member profile for this prototype.
 * Verification is a nested state, not a content record.
 */
const INTEREST_OPTIONS = [
  '视觉/UI设计',
  '美术/包装设计',
  '广告视频',
  'AI短剧',
  '广告投放',
  'AI编程',
  '内容运营',
  '跨境电商',
  '智能硬件'
];

const ID_TYPES = ['idcard', 'hkmo', 'passport'];

function blankVerification() {
  return {
    status: 'none',
    realName: '',
    idNumber: '',
    idType: 'idcard',
    idPhoto: '',
    idUploaded: false,
    pendingAt: 0
  };
}

function createDefault() {
  return {
    nickname: 'Fabio.W',
    phone: '138****8888',
    city: '广州',
    interests: ['AI编程', '内容运营'],
    verification: blankVerification()
  };
}

function statusOf(profile) {
  const verification = profile && profile.verification;
  if (!verification) return 'none';
  if (verification.status === 'pending' || verification.status === 'verified') {
    return verification.status;
  }
  return 'none';
}

function normalizeInterests(list) {
  const source = Array.isArray(list) ? list : [];
  const out = [];
  for (let i = 0; i < source.length; i++) {
    if (INTEREST_OPTIONS.indexOf(source[i]) >= 0 && out.indexOf(source[i]) < 0) {
      out.push(source[i]);
    }
  }
  return out;
}

function normalizeIdType(idType) {
  return ID_TYPES.indexOf(idType) >= 0 ? idType : 'idcard';
}

module.exports = {
  INTEREST_OPTIONS: INTEREST_OPTIONS,
  ID_TYPES: ID_TYPES,
  createDefault: createDefault,
  blankVerification: blankVerification,
  statusOf: statusOf,
  normalizeInterests: normalizeInterests,
  normalizeIdType: normalizeIdType
};
