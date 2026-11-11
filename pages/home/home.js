const localeBehavior = require('../../behaviors/locale');
const localeStore = require('../../services/locale-store');
const feedService = require('../../services/feed-service');
const favoriteStore = require('../../services/favorite-store');
const navigation = require('../../services/navigation');
const covers = require('../../utils/covers');

Page({
  behaviors: [localeBehavior],
  data: {
    banner: covers.banner,
    filter: 'all',
    filters: [],
    cards: [],
  },
  onShow() {
    const t = this.refreshLang();
    localeStore.applyTabBar();
    wx.setNavigationBarTitle({ title: t.tab_home });
    this.paint(t);
  },
  paint(t) {
    const filter = this.data.filter || 'all';
    this.setData({
      filter: filter,
      filters: [
        { key: 'all', label: t.filter_all },
        { key: 'news', label: t.filter_news },
        { key: 'interview', label: t.filter_interview },
        { key: 'feature', label: t.filter_feature },
        { key: 'activity', label: t.filter_activity },
        { key: 'job', label: t.filter_job },
        { key: 'other', label: t.filter_other }
      ],
      cards: feedService.homeCards(filter, t)
    });
  },
  onFilter(e) {
    this.setData({ filter: e.currentTarget.dataset.key });
    this.paint(localeStore.pack());
  },
  onOpen(e) {
    navigation.open(e.detail.kind, e.detail.id);
  },
  onFav(e) {
    favoriteStore.toggle(e.detail.favoriteKey);
    this.paint(localeStore.pack());
  }
});
