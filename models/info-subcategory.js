/**
 * Sub-categories on the 资讯 page.
 * Keys stay in English. Visible labels live in locale packs.
 */
const KEYS = ['news', 'interview', 'events', 'community'];
const DEFAULT = 'news';

function isKey(key) {
  return KEYS.indexOf(key) >= 0;
}

module.exports = {
  KEYS: KEYS,
  DEFAULT: DEFAULT,
  isKey: isKey
};
