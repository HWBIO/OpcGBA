/**
 * Home feed composition.
 * Each entry is a feed item wrapping one news, activity, job, or promo entity.
 */
const feedItem = require('../models/feed-item');
const news = require('../models/news');
const activity = require('../models/activity');
const job = require('../models/job');
const promo = require('../models/promo');
const favoriteStore = require('./favorite-store');

const HOME_LIMIT = 10;
const MIX_LIMIT = 4;

function take(list, count) {
  return list.slice(0, count);
}

function homeFeed(filter) {
  if (filter === 'news') {
    return take(news.list(), HOME_LIMIT).map(function (entity) {
      return feedItem.wrap('news', entity);
    });
  }
  if (filter === 'interview') {
    return take(news.listByType('访谈'), HOME_LIMIT).map(function (entity) {
      return feedItem.wrap('news', entity);
    });
  }
  if (filter === 'feature') {
    return take(news.listByType('特稿'), HOME_LIMIT).map(function (entity) {
      return feedItem.wrap('news', entity);
    });
  }
  if (filter === 'activity') {
    return take(activity.list(), HOME_LIMIT).map(function (entity) {
      return feedItem.wrap('activity', entity);
    });
  }
  if (filter === 'job') {
    return job.list().map(function (entity) {
      return feedItem.wrap('job', entity);
    });
  }
  if (filter === 'other') {
    return promo.list().map(function (entity) {
      return feedItem.wrap('promo', entity);
    });
  }
  const newsItems = take(news.list(), MIX_LIMIT);
  const activityItems = take(activity.list(), MIX_LIMIT);
  const jobItems = take(job.list(), MIX_LIMIT);
  const max = Math.max(newsItems.length, activityItems.length, jobItems.length);
  const out = [];
  for (let i = 0; i < max; i++) {
    if (newsItems[i]) out.push(feedItem.wrap('news', newsItems[i]));
    if (activityItems[i]) out.push(feedItem.wrap('activity', activityItems[i]));
    if (jobItems[i]) out.push(feedItem.wrap('job', jobItems[i]));
  }
  return out;
}

function present(item, t) {
  const favored = favoriteStore.has(item.favoriteKey);
  if (item.kind === 'news') return news.toFeedCard(item.entity, t, favored);
  if (item.kind === 'activity') return activity.toListCard(item.entity, t, favored);
  if (item.kind === 'job') return job.toFeedCard(item.entity, t, favored);
  if (item.kind === 'promo') return promo.toCard(item.entity, t, favored);
  return null;
}

function homeCards(filter, t) {
  const items = homeFeed(filter);
  const cards = [];
  for (let i = 0; i < items.length; i++) {
    const card = present(items[i], t);
    if (card) cards.push(card);
  }
  return cards;
}

module.exports = {
  homeFeed: homeFeed,
  homeCards: homeCards
};
