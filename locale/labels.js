function cityLabel(city, t) {
  if (!city) return t.nationwide;
  const label = t['city_' + city];
  return label || city;
}

function articleTypeLabel(articleType, t) {
  if (articleType === '访谈') return t.article_interview;
  if (articleType === '新闻') return t.article_news;
  if (articleType === '特稿') return t.article_feature;
  return articleType || '';
}

module.exports = {
  cityLabel: cityLabel,
  articleTypeLabel: articleTypeLabel
};
