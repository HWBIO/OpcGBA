const localeBehavior = require('../../behaviors/locale');
const localeStore = require('../../services/locale-store');
const community = require('../../models/community');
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
    const entity = community.getById(this.itemId);
    if (!entity) {
      this.shareTitle = 'OPCGBA';
      this.setData({ view: null, missing: true });
      return;
    }
    const view = community.toDetail(entity, t, favoriteStore.has(community.favoriteKeyOf(entity.id)));
    this.shareTitle = view.title;
    this.setData({ view: view, missing: false });
  },
  onFav() {
    const view = this.data.view;
    if (!view) return;
    favoriteStore.toggle(view.favoriteKey);
    this.load(localeStore.pack());
  },
  onShareAppMessage() {
    return {
      title: this.shareTitle || 'OPCGBA',
      path: '/pages/community-detail/community-detail?id=' + this.itemId
    };
  }
});
