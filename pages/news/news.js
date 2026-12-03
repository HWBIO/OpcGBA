const localeBehavior = require('../../behaviors/locale');
const localeStore = require('../../services/locale-store');
const infoSub = require('../../models/info-subcategory');
const news = require('../../models/news');
const activity = require('../../models/activity');
const community = require('../../models/community');
const favoriteStore = require('../../services/favorite-store');
const navigation = require('../../services/navigation');

function cardsFor(records, model, t) {
  const cards = [];
  for (let i = 0; i < records.length; i++) {
    const entity = records[i];
    cards.push(model.toListCard(entity, t, favoriteStore.has(model.favoriteKeyOf(entity.id))));
  }
  return cards;
}

function recordsFor(sub) {
  if (sub === 'interview') return { model: news, records: news.listByType('访谈') };
  if (sub === 'events') return { model: activity, records: activity.list() };
  if (sub === 'community') return { model: community, records: community.listNewest() };
  return { model: news, records: news.listByArticleTypes(['新闻', '特稿']) };
}

Page({
  behaviors: [localeBehavior],
  data: {
    sub: infoSub.DEFAULT,
    tabs: [],
    cards: [],
  },
  onShow() {
    const t = this.refreshLang();
    localeStore.applyTabBar();
    wx.setNavigationBarTitle({ title: t.tab_news });
    this.paint(t);
  },
  paint(t) {
    const sub = infoSub.isKey(this.data.sub) ? this.data.sub : infoSub.DEFAULT;
    const picked = recordsFor(sub);
    this.setData({
      sub: sub,
      tabs: [
        { key: 'news', label: t.info_news },
        { key: 'interview', label: t.info_interview },
        { key: 'events', label: t.info_events },
        { key: 'community', label: t.info_community }
      ],
      cards: cardsFor(picked.records, picked.model, t)
    });
  },
  onSub(e) {
    this.setData({ sub: e.currentTarget.dataset.key });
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
