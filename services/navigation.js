const ROUTES = {
  news: '/pages/news-detail/news-detail',
  activity: '/pages/activity-detail/activity-detail',
  community: '/pages/community-detail/community-detail',
  job: '/pages/job-detail/job-detail',
  promo: '/pages/fbti/fbti'
};

function open(kind, id) {
  if (kind === 'promo') {
    wx.navigateTo({ url: ROUTES.promo });
    return;
  }
  const base = ROUTES[kind];
  if (!base) return;
  wx.navigateTo({ url: base + '?id=' + id });
}

module.exports = {
  open: open
};
