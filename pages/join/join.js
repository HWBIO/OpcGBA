const localeBehavior = require('../../behaviors/locale');

Page({
  behaviors: [localeBehavior],
  onShow() {
    const t = this.refreshLang();
    wx.setNavigationBarTitle({ title: t.nav_join });
  }
});
