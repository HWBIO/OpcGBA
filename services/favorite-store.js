/**
 * Favorites are stored per content kind.
 * Resolving a row always goes back through that kind's model.
 */
const storage = require('./storage');
const favoriteKey = require('../models/favorite-key');
const news = require('../models/news');
const activity = require('../models/activity');
const community = require('../models/community');
const job = require('../models/job');

const READERS = {
  news: news,
  activity: activity,
  community: community,
  job: job
};

function has(key) {
  const parsed = favoriteKey.parse(key);
  if (!parsed) return false;
  const bucket = storage.read().favorites[parsed.kind] || [];
  for (let i = 0; i < bucket.length; i++) {
    if (String(bucket[i]) === String(parsed.id)) return true;
  }
  return false;
}

function toggle(key) {
  const parsed = favoriteKey.parse(key);
  if (!parsed) return false;
  let added = false;
  storage.update(function (doc) {
    const bucket = doc.favorites[parsed.kind];
    let index = -1;
    for (let i = 0; i < bucket.length; i++) {
      if (String(bucket[i]) === String(parsed.id)) {
        index = i;
        break;
      }
    }
    if (index >= 0) bucket.splice(index, 1);
    else {
      bucket.push(parsed.id);
      added = true;
    }
  });
  return added;
}

function count(kind) {
  const bucket = storage.read().favorites[kind];
  return bucket ? bucket.length : 0;
}

function entities(kind) {
  const model = READERS[kind];
  if (!model) return [];
  const bucket = storage.read().favorites[kind] || [];
  const out = [];
  for (let i = 0; i < bucket.length; i++) {
    const entity = model.getById(bucket[i]);
    if (entity) out.push(entity);
  }
  return out;
}

function rows(kind, t) {
  const model = READERS[kind];
  if (!model) return [];
  const list = entities(kind);
  const out = [];
  for (let i = 0; i < list.length; i++) out.push(model.toFavoriteRow(list[i], t));
  return out;
}

module.exports = {
  has: has,
  toggle: toggle,
  count: count,
  entities: entities,
  rows: rows
};
