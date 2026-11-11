const storage = require('./storage');
const i18n = require('../locale/i18n');

function getLang() {
  return i18n.normalize(storage.read().locale);
}

function pack() {
  return i18n.pack(getLang());
}

function applyTabBar() {
  const t = pack();
  const texts = [t.tab_home, t.tab_news, t.tab_community, t.tab_mine];
  for (let i = 0; i < texts.length; i++) {
    wx.setTabBarItem({
      index: i,
      text: texts[i],
      fail: function () {}
    });
  }
}

function setLang(lang) {
  const next = i18n.normalize(lang);
  storage.update(function (doc) {
    doc.locale = next;
  });
  applyTabBar();
  return next;
}

module.exports = {
  getLang: getLang,
  pack: pack,
  setLang: setLang,
  applyTabBar: applyTabBar
};
