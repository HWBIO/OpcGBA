const localeBehavior = require('../../behaviors/locale');
const localeStore = require('../../services/locale-store');
const activity = require('../../models/activity');
const favoriteStore = require('../../services/favorite-store');

Page({
  behaviors: [localeBehavior],
  data: { view: null, missing: false },
  onLoad(query) {
    this.itemId = query.id;
  },
  onShow() {
    const t = this.refreshLang();
    wx.setNavigationBarTitle({ title: t.nav_detail });
    wx.showShareMenu({ withShareTicket: false, menus: ['shareAppMessage'], fail: function () {} });
    this.load(t);
  },
  load(t) {
    const entity = activity.getById(this.itemId);
    if (!entity) {
      this.shareTitle = 'OPCGBA';
      this.setData({ view: null, missing: true });
      return;
    }
    const view = activity.toDetail(entity, t, favoriteStore.has(activity.favoriteKeyOf(entity.id)));
    this.shareTitle = view.title;
    this.setData({ view: view, missing: false });
  },
  onFav() {
    const view = this.data.view;
    if (!view) return;
    favoriteStore.toggle(view.favoriteKey);
    this.load(localeStore.pack());
  },
  onSignup() {
    const t = localeStore.pack();
    wx.showToast({ title: t.signup_ok, icon: 'success' });
  },
  onShareAppMessage() {
    return {
      title: this.shareTitle || 'OPCGBA',
      path: '/pages/activity-detail/activity-detail?id=' + this.itemId
    };
  }
});
