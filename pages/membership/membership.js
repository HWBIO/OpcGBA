const localeBehavior = require('../../behaviors/locale');
const localeStore = require('../../services/locale-store');
const session = require('../../services/session-store');

Page({
  behaviors: [localeBehavior],
  onShow() {
    const t = this.refreshLang();
    wx.setNavigationBarTitle({ title: t.member_choose });
    if (!session.getState().isLoggedIn) {
      wx.showToast({ title: t.need_login, icon: 'none' });
      setTimeout(function () {
        wx.navigateBack({
          fail: function () {
            wx.switchTab({ url: '/pages/mine/mine' });
          }
        });
      }, 500);
    }
  },
  goPersonal() {
    wx.navigateTo({ url: '/pages/verify/verify' });
  },
  goEnterprise() {
    wx.navigateTo({ url: '/pages/enterprise/enterprise' });
  }
});
