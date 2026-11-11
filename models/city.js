/** Canonical city keys. Labels live in locale packs; records store these keys. */
const ALL = ['全部', '北京', '上海', '广州', '深圳', '珠海', '佛山', '惠州', '东莞', '中山', '江门', '肇庆', '香港', '澳门'];
const MAIN = ['全部', '北京', '广州', '深圳', '上海', '东莞', '珠海'];

function isKnown(city) {
  return ALL.indexOf(city) >= 0;
}

module.exports = {
  ALL: ALL,
  MAIN: MAIN,
  isKnown: isKnown
};
