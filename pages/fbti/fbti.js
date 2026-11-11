const localeBehavior = require('../../behaviors/locale');
const promo = require('../../models/promo');

Page({
  behaviors: [localeBehavior],
  data: { title: '', summary: '' },
  onShow() {
    const t = this.refreshLang();
    wx.setNavigationBarTitle({ title: t.nav_fbti });
    const entity = promo.getById('fbti');
    this.setData({
      title: entity ? entity.title : '',
      summary: entity ? entity.summary : ''
    });
  }
});
