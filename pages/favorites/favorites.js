const localeBehavior = require('../../behaviors/locale');
const favoriteStore = require('../../services/favorite-store');
const session = require('../../services/session-store');

Page({
  behaviors: [localeBehavior],
  data: { dirs: [] },
  onShow() {
    const t = this.refreshLang();
    wx.setNavigationBarTitle({ title: t.nav_fav });
    if (!session.getState().isLoggedIn) {
      wx.showToast({ title: t.need_login, icon: 'none' });
      setTimeout(function () {
        wx.navigateBack({
          fail: function () {
            wx.switchTab({ url: '/pages/mine/mine' });
          }
        });
      }, 500);
      return;
    }
    this.setData({
      dirs: [
        { key: 'news', name: t.fav_news, icon: '📰', count: favoriteStore.count('news') },
        { key: 'activity', name: t.fav_activity, icon: '📅', count: favoriteStore.count('activity') },
        { key: 'community', name: t.fav_community, icon: '📍', count: favoriteStore.count('community') },
        { key: 'job', name: t.fav_job, icon: '💼', count: favoriteStore.count('job') }
      ]
    });
  },
  onOpen(e) {
    wx.navigateTo({ url: '/pages/fav-list/fav-list?type=' + e.currentTarget.dataset.key });
  }
});
