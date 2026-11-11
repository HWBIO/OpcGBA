function cityLabel(city, t) {
  if (!city) return t.nationwide;
  const label = t['city_' + city];
  return label || city;
}

function newsCategoryLabel(category, t) {
  if (category === '政策') return t.policy;
  if (category === '资讯') return t.news_type;
  return category || '';
}

module.exports = {
  cityLabel: cityLabel,
  newsCategoryLabel: newsCategoryLabel
};
