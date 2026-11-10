const localeBehavior = require('../../behaviors/locale');
const favoriteStore = require('../../services/favorite-store');
const session = require('../../services/session-store');
const navigation = require('../../services/navigation');

Page({
  behaviors: [localeBehavior],
  data: { rows: [] },
  onLoad(query) {
    this.kind = query.type || 'news';
  },
  onShow() {
    const t = this.refreshLang();
    wx.setNavigationBarTitle({ title: t.nav_fav_list });
    if (!session.getState().isLoggedIn) {
      wx.navigateBack({
        fail: function () {
          wx.switchTab({ url: '/pages/mine/mine' });
        }
      });
      return;
    }
    this.setData({ rows: favoriteStore.rows(this.kind, t) });
  },
  onOpen(e) {
    navigation.open(e.currentTarget.dataset.kind, e.currentTarget.dataset.id);
  }
});
