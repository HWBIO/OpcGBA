const localeBehavior = require('../../behaviors/locale');
const localeStore = require('../../services/locale-store');
const project = require('../../models/project');
const job = require('../../models/job');
const favoriteStore = require('../../services/favorite-store');
const navigation = require('../../services/navigation');

function jobCards(records, t) {
  const cards = [];
  for (let i = 0; i < records.length; i++) {
    const entity = records[i];
    cards.push(job.toListCard(entity, t, favoriteStore.has(job.favoriteKeyOf(entity.id))));
  }
  return cards;
}

Page({
  behaviors: [localeBehavior],
  data: {
    tab: 'project',
    jobsCity: '全部',
    projects: [],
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
      projects: project.list(),
      jobCards: jobCards(job.listForBoard(this.data.jobsCity), t)
    });
  },
  onTab(e) {
    this.setData({ tab: e.currentTarget.dataset.tab });
  },
  onJobsCity(e) {
    this.setData({ jobsCity: e.detail.city });
    this.paint(localeStore.pack());
  },
  onProject(e) {
    wx.navigateTo({ url: '/pages/project-detail/project-detail?id=' + e.currentTarget.dataset.id });
  },
  onOpen(e) {
    navigation.open(e.detail.kind, e.detail.id);
  },
  onFav(e) {
    favoriteStore.toggle(e.detail.favoriteKey);
    this.paint(localeStore.pack());
  }
});
