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

const ID_TYPES = ['cn_id', 'cn_passport', 'hk_id', 'mo_id'];
const ORG_TYPES = ['cn_license', 'hk_br', 'mo_license'];

function blankVerification() {
  return {
    status: 'none',
    realName: '',
    idNumber: '',
    idType: 'cn_id',
    idPhoto: '',
    idUploaded: false,
    pendingAt: 0
  };
}

function blankEnterprise() {
  return {
    status: 'none',
    docType: 'cn_license',
    phone: '',
    email: ''
  };
}

function createDefault() {
  return {
    nickname: 'Fabio.W',
    phone: '138****8888',
    city: '广州',
    interests: ['AI编程', '内容运营'],
    verification: blankVerification(),
    enterprise: blankEnterprise()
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
  if (idType === 'idcard') return 'cn_id';
  if (idType === 'passport') return 'cn_passport';
  if (idType === 'hkmo') return 'cn_id';
  return ID_TYPES.indexOf(idType) >= 0 ? idType : 'cn_id';
}

function normalizeOrgType(docType) {
  return ORG_TYPES.indexOf(docType) >= 0 ? docType : 'cn_license';
}

function enterpriseStatusOf(profile) {
  const enterprise = profile && profile.enterprise;
  if (!enterprise) return 'none';
  if (enterprise.status === 'pending' || enterprise.status === 'verified' || enterprise.status === 'failed') {
    return enterprise.status;
  }
  return 'none';
}

module.exports = {
  INTEREST_OPTIONS: INTEREST_OPTIONS,
  ID_TYPES: ID_TYPES,
  ORG_TYPES: ORG_TYPES,
  createDefault: createDefault,
  blankVerification: blankVerification,
  blankEnterprise: blankEnterprise,
  statusOf: statusOf,
  enterpriseStatusOf: enterpriseStatusOf,
  normalizeInterests: normalizeInterests,
  normalizeIdType: normalizeIdType,
  normalizeOrgType: normalizeOrgType
};
