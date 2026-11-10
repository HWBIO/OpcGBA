const localeBehavior = require('../../behaviors/locale');
const localeStore = require('../../services/locale-store');
const community = require('../../models/community');
const job = require('../../models/job');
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

Page({
  behaviors: [localeBehavior],
  data: {
    tab: 'community',
    communityCity: '全部',
    jobsCity: '全部',
    communityCards: [],
    jobCards: [],
  },
  onShow() {
    const t = this.refreshLang();
    localeStore.applyTabBar();
    wx.setNavigationBarTitle({ title: t.tab_community });
    this.paint(t);
  },
  paint(t) {
    this.setData({
      communityCards: cardsFor(community.listByCity(this.data.communityCity).slice(0, 8), community, t),
      jobCards: cardsFor(job.listByCity(this.data.jobsCity).slice(0, 8), job, t)
    });
  },
  onTab(e) {
    this.setData({ tab: e.currentTarget.dataset.tab });
  },
  onCommunityCity(e) {
    this.setData({ communityCity: e.detail.city });
    this.paint(localeStore.pack());
  },
  onJobsCity(e) {
    this.setData({ jobsCity: e.detail.city });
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
