const localeBehavior = require('../../behaviors/locale');
const localeStore = require('../../services/locale-store');
const news = require('../../models/news');
const favoriteStore = require('../../services/favorite-store');
const navigation = require('../../services/navigation');

Page({
  behaviors: [localeBehavior],
  data: {
    city: '全部',
    cards: [],
  },
  onShow() {
    const t = this.refreshLang();
    localeStore.applyTabBar();
    wx.setNavigationBarTitle({ title: t.tab_news });
    this.paint(t);
  },
  paint(t) {
    const records = news.listByCity(this.data.city).slice(0, 10);
    const cards = [];
    for (let i = 0; i < records.length; i++) {
      const entity = records[i];
      cards.push(news.toListCard(entity, t, favoriteStore.has(news.favoriteKeyOf(entity.id))));
    }
    this.setData({ cards: cards });
  },
  onCity(e) {
    this.setData({ city: e.detail.city });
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
