const localeBehavior = require('../../behaviors/locale');
const localeStore = require('../../services/locale-store');
const project = require('../../models/project');

Page({
  behaviors: [localeBehavior],
  data: { item: null },
  onLoad(query) {
    this.itemId = query.id;
  },
  onShow() {
    const t = this.refreshLang();
    wx.setNavigationBarTitle({ title: t.nav_detail });
    const item = project.getById(this.itemId);
    this.setData({ item: item });
  }
});
