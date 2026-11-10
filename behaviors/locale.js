const localeStore = require('../services/locale-store');
const i18n = require('../locale/i18n');

module.exports = Behavior({
  data: {
    lang: 'zh-CN',
    t: i18n.pack('zh-CN')
  },
  methods: {
    refreshLang() {
      const lang = localeStore.getLang();
      const t = localeStore.pack();
      this.setData({ lang: lang, t: t });
      return t;
    }
  }
});
