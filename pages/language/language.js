const localeBehavior = require('../../behaviors/locale');
const localeStore = require('../../services/locale-store');

Page({
  behaviors: [localeBehavior],
  data: {
    current: 'zh-CN',
    options: [
      { id: 'zh-CN', label: '简体中文' },
      { id: 'en', label: 'English' },
      { id: 'zh-TW', label: '繁體中文' }
    ],
  },
  onShow() {
    const t = this.refreshLang();
    wx.setNavigationBarTitle({ title: t.language });
    this.setData({ current: localeStore.getLang() });
  },
  onPick(e) {
    const lang = localeStore.setLang(e.currentTarget.dataset.lang);
    const t = this.refreshLang();
    wx.setNavigationBarTitle({ title: t.language });
    this.setData({ current: lang });
  }
});
