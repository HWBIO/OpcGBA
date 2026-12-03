/**
 * Outsourcing tasks shown on the 项目 list.
 * Fields: id, title, price, source, category.
 * No city, seller, deadline, or listing URL.
 */
const records = require('../data/projects');

function create(raw) {
  return {
    id: raw.id,
    title: raw.title,
    price: raw.price || '',
    source: raw.source || '',
    category: raw.category || ''
  };
}

function list() {
  const out = [];
  for (let i = 0; i < records.length; i++) out.push(create(records[i]));
  return out;
}

function getById(id) {
  const n = Number(id);
  for (let i = 0; i < records.length; i++) {
    if (Number(records[i].id) === n) return create(records[i]);
  }
  return null;
}

module.exports = {
  list: list,
  getById: getById
};
