const localeBehavior = require('../../behaviors/locale');
const localeStore = require('../../services/locale-store');
const session = require('../../services/session-store');
const profileModel = require('../../models/profile');

Page({
  behaviors: [localeBehavior],
  data: {
    nickname: '',
    phone: '',
    city: '广州',
    interests: [],
    interestItems: [],
    ready: false,
  },
  onLoad() {
    if (!session.getState().isLoggedIn) return;
    const profile = session.getState().profile;
    this.setData({
      nickname: profile.nickname,
      phone: profile.phone,
      city: profile.city,
      interests: profile.interests.slice(),
      ready: true
    });
    this.syncInterests();
  },
  onShow() {
    const t = this.refreshLang();
    wx.setNavigationBarTitle({ title: t.nav_edit });
    if (!session.getState().isLoggedIn) {
      this.leave(t);
      return;
    }
    this.syncInterests();
  },
  leave(t) {
    wx.showToast({ title: t.need_login, icon: 'none' });
    setTimeout(function () {
      wx.navigateBack({
        fail: function () {
          wx.switchTab({ url: '/pages/mine/mine' });
        }
      });
    }, 500);
  },
  syncInterests() {
    const selected = this.data.interests || [];
    const items = [];
    const options = profileModel.INTEREST_OPTIONS;
    for (let i = 0; i < options.length; i++) {
      items.push({
        value: options[i],
        on: selected.indexOf(options[i]) >= 0
      });
    }
    this.setData({ interestItems: items });
  },
  onName(e) {
    this.setData({ nickname: e.detail.value });
  },
  onCity(e) {
    this.setData({ city: e.detail.city });
  },
  onInterest(e) {
    const value = e.currentTarget.dataset.value;
    const interests = this.data.interests.slice();
    const index = interests.indexOf(value);
    if (index >= 0) interests.splice(index, 1);
    else interests.push(value);
    this.setData({ interests: interests });
    this.syncInterests();
  },
  onSave() {
    const t = localeStore.pack();
    const nickname = (this.data.nickname || '').trim();
    if (!nickname) {
      wx.showToast({ title: t.need_nickname, icon: 'none' });
      return;
    }
    session.updateProfile({
      nickname: nickname,
      city: this.data.city,
      interests: this.data.interests
    });
    wx.showToast({ title: t.save_ok, icon: 'success' });
    setTimeout(function () {
      wx.navigateBack();
    }, 400);
  }
});
