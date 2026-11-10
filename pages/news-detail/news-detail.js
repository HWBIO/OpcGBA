const localeBehavior = require('../../behaviors/locale');
const localeStore = require('../../services/locale-store');
const news = require('../../models/news');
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
    const entity = news.getById(this.itemId);
    if (!entity) {
      this.shareTitle = 'OPCGBA';
      this.setData({ view: null, missing: true });
      return;
    }
    const view = news.toDetail(entity, t, favoriteStore.has(news.favoriteKeyOf(entity.id)));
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
      path: '/pages/news-detail/news-detail?id=' + this.itemId
    };
  }
});
