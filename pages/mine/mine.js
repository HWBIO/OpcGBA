const localeBehavior = require('../../behaviors/locale');
const localeStore = require('../../services/locale-store');
const session = require('../../services/session-store');
const profileModel = require('../../models/profile');
const labels = require('../../locale/labels');

function langName(lang) {
  if (lang === 'en') return 'English';
  if (lang === 'zh-TW') return '繁體中文';
  return '简体中文';
}

Page({
  behaviors: [localeBehavior],
  data: {
    isLoggedIn: false,
    nickname: '',
    phone: '',
    cityLabel: '',
    status: 'none',
    langLabel: '简体中文',
    loginSheet: false,
    loginAgreed: false,
  },
  onShow() {
    session.settleVerification();
    const t = this.refreshLang();
    localeStore.applyTabBar();
    wx.setNavigationBarTitle({ title: t.tab_mine });
    this.paint(t);
    this.armTimer();
  },
  onHide() {
    this.clearTimer();
  },
  onUnload() {
    this.clearTimer();
  },
  clearTimer() {
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }
  },
  armTimer() {
    this.clearTimer();
    const wait = session.msUntilSettle();
    if (wait < 0) return;
    const that = this;
    this._timer = setTimeout(function () {
      session.settleVerification();
      that.paint(localeStore.pack());
    }, wait);
  },
  paint(t) {
    const state = session.getState();
    const profile = state.profile;
    this.setData({
      isLoggedIn: state.isLoggedIn,
      nickname: profile.nickname,
      phone: profile.phone,
      cityLabel: labels.cityLabel(profile.city, t),
      status: profileModel.statusOf(profile),
      langLabel: langName(this.data.lang)
    });
  },
  onLogin() {
    const t = localeStore.pack();
    if (session.getState().isLoggedIn) {
      session.logout();
      this.clearTimer();
      this.setData({ loginSheet: false, loginAgreed: false });
      wx.showToast({ title: t.logout_ok, icon: 'none' });
      this.paint(t);
      return;
    }
    this.setData({ loginSheet: true, loginAgreed: false });
  },
  onCloseLogin() {
    this.setData({ loginSheet: false, loginAgreed: false });
  },
  onToggleAgree() {
    this.setData({ loginAgreed: !this.data.loginAgreed });
  },
  onOneTap() {
    const t = localeStore.pack();
    if (!this.data.loginAgreed) {
      wx.showToast({ title: t.login_need_agree, icon: 'none' });
      return;
    }
    this.setData({ loginSheet: false });
    this.finishLogin(t);
  },
  finishLogin(t) {
    wx.showLoading({ title: t.logging_in, mask: true });
    let finished = false;
    const that = this;
    const done = function () {
      if (finished) return;
      finished = true;
      session.login();
      wx.hideLoading();
      wx.showToast({ title: t.login_ok, icon: 'success' });
      that.paint(localeStore.pack());
    };
    wx.login({ success: done, fail: done });
    setTimeout(done, 2500);
  },
  goEdit() {
    wx.navigateTo({ url: '/pages/profile-edit/profile-edit' });
  },
  goVerify() {
    wx.navigateTo({ url: '/pages/membership/membership' });
  },
  goFav() {
    wx.navigateTo({ url: '/pages/favorites/favorites' });
  },
  goFbti() {
    wx.navigateTo({ url: '/pages/fbti/fbti' });
  },
  goJoin() {
    wx.navigateTo({ url: '/pages/join/join' });
  },
  goLanguage() {
    wx.navigateTo({ url: '/pages/language/language' });
  },
  noop() {}
});
