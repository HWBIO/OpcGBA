/**
 * Bundle the mini program models, data, locale, and services into preview/index.html.
 * The browser file is a classic script (no ES modules) so it opens from file://.
 */
var fs = require('fs');
var os = require('os');
var path = require('path');
var childProcess = require('child_process');

var root = path.resolve(__dirname, '..');
var entry = 'preview/src/app.js';
var outFile = path.join(root, 'preview', 'index.html');
var cssFile = path.join(root, 'preview', 'src', 'app.css');

function resolveId(fromFile, request) {
  if (request.charAt(0) !== '.') {
    throw new Error('Only relative requires can be bundled (' + request + ' from ' + fromFile + ')');
  }
  var base = fromFile.split('/').slice(0, -1);
  var parts = request.split('/');
  for (var i = 0; i < parts.length; i++) {
    if (parts[i] === '' || parts[i] === '.') continue;
    if (parts[i] === '..') base.pop();
    else base.push(parts[i]);
  }
  var id = base.join('/');
  if (id.slice(-3) !== '.js') id += '.js';
  return id;
}

function collect(id, order, seen) {
  if (seen[id]) return;
  seen[id] = true;
  var abs = path.join(root, id);
  if (!fs.existsSync(abs)) throw new Error('Missing module ' + id);
  var code = fs.readFileSync(abs, 'utf8');
  var re = /require\(\s*['"](\.[^'"]+)['"]\s*\)/g;
  var match;
  while ((match = re.exec(code))) {
    collect(resolveId(id, match[1]), order, seen);
  }
  order.push({ id: id, code: code });
}

function bundle() {
  var order = [];
  collect(entry, order, {});
  var body = [];
  body.push('var __modules = {};');
  body.push('var __cache = {};');
  body.push('function __resolve(fromFile, request) {');
  body.push('  var base = fromFile.split("/").slice(0, -1);');
  body.push('  var parts = request.split("/");');
  body.push('  for (var i = 0; i < parts.length; i++) {');
  body.push('    if (parts[i] === "" || parts[i] === ".") continue;');
  body.push('    if (parts[i] === "..") base.pop();');
  body.push('    else base.push(parts[i]);');
  body.push('  }');
  body.push('  var id = base.join("/");');
  body.push('  if (id.slice(-3) !== ".js") id += ".js";');
  body.push('  return id;');
  body.push('}');
  body.push('function __requireFrom(fromFile) {');
  body.push('  return function (request) {');
  body.push('    var id = __resolve(fromFile, request);');
  body.push('    if (!__modules[id]) throw new Error("Cannot find module " + request + " from " + fromFile);');
  body.push('    if (!__cache[id]) {');
  body.push('      var module = { exports: {} };');
  body.push('      __cache[id] = module;');
  body.push('      __modules[id](module, module.exports, __requireFrom(id));');
  body.push('    }');
  body.push('    return __cache[id].exports;');
  body.push('  };');
  body.push('}');
  for (var i = 0; i < order.length; i++) {
    body.push('__modules[' + JSON.stringify(order[i].id) + '] = function (module, exports, require) {');
    body.push(order[i].code);
    body.push('};');
  }
  body.push('__requireFrom("' + entry + '")("./app.js");');
  return { js: body.join('\n'), files: order.map(function (item) { return item.id; }) };
}

function assertModels() {
  var news = require('../models/news');
  var activity = require('../models/activity');
  var community = require('../models/community');
  var job = require('../models/job');
  var feed = require('../services/feed-service');
  if (!news.list().length || !activity.list().length || !community.list().length || !job.list().length) {
    throw new Error('A domain list is empty');
  }
  var wrapped = feed.homeFeed('all');
  if (!wrapped[0] || wrapped[0].kind !== 'news' || !wrapped[0].entity || wrapped[0].entity.title !== news.list()[0].title) {
    throw new Error('Home feed is not wrapping news entities');
  }
  if (!wrapped[1] || wrapped[1].kind !== 'activity' || !wrapped[1].entity || !wrapped[1].entity.location) {
    throw new Error('Home feed is not wrapping activity entities');
  }
  if (!wrapped[2] || wrapped[2].kind !== 'job' || !wrapped[2].entity || !wrapped[2].entity.employer) {
    throw new Error('Home feed is not wrapping job entities');
  }
  var covers = require('../utils/covers');
  var i18n = require('../locale/i18n');
  var zh = i18n.pack('zh-CN');
  var listedNews = news.list();
  var demoNews = [];
  for (var n = 0; n < listedNews.length; n++) {
    if (covers.pool.indexOf(listedNews[n].img) >= 0) demoNews.push(listedNews[n]);
  }
  if (demoNews.length !== covers.pool.length) {
    throw new Error('News count should match the demo photo pool');
  }
  for (var d = 0; d < demoNews.length; d++) {
    if (demoNews[d].img !== covers.pool[d]) {
      throw new Error('News ' + demoNews[d].id + ' is not the ordered demo photo');
    }
  }
  if (covers.banner !== '/assets/images/banner-home.jpg') {
    throw new Error('Home banner is not the local demo photo');
  }
  if (covers.forId(101) !== '/assets/images/picsum-1021.jpg' || covers.forId(1) !== '/assets/images/picsum-1016.jpg' || covers.forId(8) !== '/assets/images/picsum-1015.jpg') {
    throw new Error('Demo photo pool index is wrong');
  }
  var activityDetail = activity.toDetail(activity.getById(101), { location: 'x', fee: 'x', time: 'x' }, false);
  var communityDetail = community.toDetail(community.getById(1), { operator: 'x', highlights: 'x' }, false);
  var jobDetail = job.toDetail(job.getById(8), { employer: 'x', deadline: 'x' }, false);
  if (activityDetail.cover !== covers.forId(101) || communityDetail.cover !== covers.forId(1) || jobDetail.cover !== covers.forId(8)) {
    throw new Error('Activity, community, or job detail left the demo photo pool');
  }
  var typeCount = { '访谈': 0, '新闻': 0, '特稿': 0 };
  for (var a = 0; a < listedNews.length; a++) {
    if (listedNews[a].category) throw new Error('News still uses a category field');
    if (!Object.prototype.hasOwnProperty.call(typeCount, listedNews[a].articleType)) {
      throw new Error('News articleType must be 访谈, 新闻, or 特稿');
    }
    typeCount[listedNews[a].articleType] += 1;
  }
  if (!typeCount['访谈'] || !typeCount['新闻'] || !typeCount['特稿']) {
    throw new Error('Each news article type must appear in the demo');
  }
  var featureNews = news.getById(1);
  var feedCard = news.toFeedCard(featureNews, zh, false);
  if (feedCard.layout !== 'cover' || feedCard.meta.indexOf('来源：') < 0 || feedCard.meta.indexOf('特稿') < 0 || feedCard.tags.length) {
    throw new Error('Home news card must show source and article type as text');
  }
  var actCard = activity.toListCard(activity.getById(101), zh, false);
  var factText = (actCard.facts || []).map(function (fact) { return fact.label + fact.value; }).join(' ');
  if (actCard.layout !== 'horizontal' || factText.indexOf('时间：') < 0 || factText.indexOf('地点：') < 0 || factText.indexOf('费用：') < 0) {
    throw new Error('Activity card is missing time, location, or fee');
  }
  var homeJob = job.toFeedCard(job.getById(1), zh, false);
  if (homeJob.layout !== 'job' || !homeJob.description || !homeJob.jobBadge) {
    throw new Error('Home job card is not a distinct job layout');
  }
  if (community.list().length < 19) throw new Error('Community records 9-19 are missing');
  var lastCommunity = community.getById(19);
  if (!lastCommunity || !lastCommunity.address || !lastCommunity.policy || !lastCommunity.contact) {
    throw new Error('Community 19 is missing address, policy, or contact');
  }
  var fallback = community.toDetail(community.getById(1), zh, false);
  var policySection = null;
  for (var s = 0; s < fallback.sections.length; s++) {
    if (fallback.sections[s].key === 'policy') policySection = fallback.sections[s];
  }
  if (!policySection || policySection.body.indexOf('提供工位') < 0) {
    throw new Error('Community policy fallback is missing');
  }
  if (fallback.actions[0].label !== '入驻指南' || fallback.actions[1].label !== '委托申请') {
    throw new Error('Community action bar labels are wrong');
  }
  if (job.list().length < 12) throw new Error('Jobs 9-12 are missing');
  var sales = job.toDetail(job.getById(9), zh, false);
  var jdKeys = sales.jd.map(function (section) { return section.key; });
  if (jdKeys.join(',') !== 'duty,qual,pay,apply') throw new Error('Job detail did not split 职责 / 资历 / 待遇 / 申请');
  if (!sales.company || sales.company.initial !== '哈' || sales.company.depositLabel !== '已交保证金' || sales.email !== 'hr@haame.com') {
    throw new Error('Job company card or contact fields are incomplete');
  }
  if (job.getById(11).phone !== '36934802' || job.getById(12).employmentType !== 'full') {
    throw new Error('Job 11-12 contact or employment type is wrong');
  }
  var savedNews = news.toDetail(news.getById(3), zh, true);
  if (savedNews.actions[0].label !== '已收藏' || savedNews.actions[1].label !== '分享' || savedNews.favoriteKey !== 'news:3') {
    throw new Error('News detail actions or favorite key are wrong');
  }
  var eventDetail = activity.toDetail(activity.getById(101), zh, false);
  if (eventDetail.favoriteKey !== 'activity:101' || eventDetail.actions[1].label !== '报名') {
    throw new Error('Activity detail must keep activity favorite keys and a signup action');
  }
  var city = require('../models/city');
  if (city.ALL.indexOf('北京') < 0 || city.MAIN.indexOf('北京') < 0) {
    throw new Error('北京 is missing from the city filter');
  }
  if (news.getById(9)) throw new Error('The salon must not remain as a news record');
  for (var sn = 0; sn < news.list().length; sn++) {
    if (news.list()[sn].title.indexOf('让社区活起来') >= 0) {
      throw new Error('The salon is still in the news list');
    }
  }
  var shanghaiActivity = activity.getById(109);
  if (!shanghaiActivity || activity.list()[0].id !== 109 || shanghaiActivity.city !== '北京' || shanghaiActivity.fee !== '免费') {
    throw new Error('Beijing activity record is missing or not first');
  }
  if (shanghaiActivity.time !== '2026-11-20 周五 · 14:00-17:00' || shanghaiActivity.location !== '北京市朝阳区' || shanghaiActivity.title.indexOf('上海') >= 0 || shanghaiActivity.location.indexOf('上海') >= 0 || shanghaiActivity.content.indexOf('上海') >= 0) {
    throw new Error('Beijing activity time, location, or leftover 上海 text is wrong');
  }
  if (shanghaiActivity.img !== '/assets/images/event-shanghai-community-live.jpg') {
    throw new Error('Beijing activity is not using the local poster');
  }
  var shanghaiActCard = activity.toListCard(shanghaiActivity, zh, false);
  var shanghaiFacts = (shanghaiActCard.facts || []).map(function (fact) { return fact.label + fact.value; }).join('\n');
  if (shanghaiActCard.layout !== 'horizontal' || shanghaiActCard.cover !== shanghaiActivity.img || shanghaiFacts.indexOf('时间：2026-11-20 周五 · 14:00-17:00') < 0 || shanghaiFacts.indexOf('地点：北京市朝阳区') < 0 || shanghaiFacts.indexOf('费用：免费') < 0) {
    throw new Error('Beijing activity card is missing time, location, fee, or banner');
  }
  var shanghaiDetail = activity.toDetail(shanghaiActivity, zh, false);
  if (shanghaiDetail.template !== 'activity' || shanghaiDetail.favoriteKey !== 'activity:109' || shanghaiDetail.actions[0].label !== '收藏' || shanghaiDetail.actions[1].label !== '报名' || shanghaiDetail.cover !== shanghaiActivity.img) {
    throw new Error('Shanghai activity detail actions or image are wrong');
  }
  if (shanghaiDetail.content.indexOf('主题：让社区活起来') < 0 || shanghaiDetail.content.indexOf('· 如何让项目、资源与需求在社区中流动？') < 0) {
    throw new Error('Shanghai activity intro is missing');
  }
  if (shanghaiDetail.tags.join(' · ') !== '即将开始 · 北京 · 沙龙') {
    throw new Error('Beijing activity status tags are wrong');
  }
  var activityFeed = feed.homeFeed('activity');
  var newsFeed = feed.homeFeed('news');
  if (!activityFeed[0] || activityFeed[0].kind !== 'activity' || activityFeed[0].entity.id !== 109) {
    throw new Error('Home activity filter does not lead with the Shanghai event');
  }
  if (!newsFeed[0] || newsFeed[0].kind !== 'news' || newsFeed[0].entity.id !== 10) {
    throw new Error('Home news filter does not lead with the interview');
  }
  for (var nf = 0; nf < newsFeed.length; nf++) {
    if (newsFeed[nf].entity.title.indexOf('让社区活起来') >= 0) {
      throw new Error('Home 资讯 filter still includes the salon');
    }
  }
  var interview = news.getById(10);
  if (!interview || news.list()[0].id !== 10 || interview.articleType !== '访谈' || interview.source !== '东方网' || interview.date !== '2024-03-15') {
    throw new Error('Interview record is missing or not first');
  }
  if (interview.img !== '/assets/images/article-img-2.jpg') {
    throw new Error('Interview cover must be Liang Wenjie with the trophy');
  }
  if (!interview.video || interview.video.src !== '/assets/video/interview-liang-wenjie-web.mp4' || interview.video.poster !== '/assets/images/interview-poster.jpg') {
    throw new Error('Interview video is not the local mp4');
  }
  if (interview.video.src.indexOf('http') >= 0 || interview.img.indexOf('http') >= 0) {
    throw new Error('Interview media must stay on local assets');
  }
  var interviewDetail = news.toDetail(interview, zh, false);
  if (interviewDetail.hideCover !== true || interviewDetail.favoriteKey !== 'news:10' || interviewDetail.actions[0].label !== '收藏' || interviewDetail.actions[1].label !== '分享') {
    throw new Error('Interview detail must hide the hero cover and keep 收藏 / 分享');
  }
  if (!interviewDetail.figures || interviewDetail.figures.length !== 3 || interviewDetail.figures[1].src !== interview.img) {
    throw new Error('Interview figures are missing or out of order');
  }
  if (interviewDetail.figures[0].caption.indexOf('国际湾区高校联盟') < 0 || interviewDetail.figures[2].caption.indexOf('奖项正面认证了文杰') < 0) {
    throw new Error('Interview photo captions do not match the article');
  }
  if (interviewDetail.content.indexOf('梁文杰（Wade )') < 0 || interviewDetail.content.indexOf('青年兴, 则国家兴') < 0) {
    throw new Error('Interview body is missing the article wording');
  }
  var interviewCard = news.toListCard(interview, zh, false);
  if (interviewCard.cover !== '/assets/images/article-img-2.jpg' || interviewCard.meta.indexOf('来源：东方网') < 0 || interviewCard.meta.indexOf('资讯类型：访谈') < 0 || interviewCard.tags.length) {
    throw new Error('Interview card must use the portrait and show source plus 访谈');
  }
  var interviewFeed = feed.homeFeed('interview');
  if (!interviewFeed.length || interviewFeed[0].entity.id !== 10) {
    throw new Error('Home 访谈 filter does not lead with this interview');
  }
  for (var iv = 0; iv < interviewFeed.length; iv++) {
    if (interviewFeed[iv].entity.articleType !== '访谈') throw new Error('访谈 filter included a non-interview');
  }
  var featureFeed = feed.homeFeed('feature');
  if (!featureFeed.length || featureFeed[0].entity.id !== 11) throw new Error('特稿 filter does not lead with the Xinhua feature');
  for (var ft = 0; ft < featureFeed.length; ft++) {
    if (featureFeed[ft].entity.articleType !== '特稿') throw new Error('特稿 filter included another article type');
  }
  var xinhua = news.getById(11);
  if (!xinhua || news.list()[1].id !== 11 || xinhua.articleType !== '特稿' || xinhua.source !== '新华社' || xinhua.date !== '2026-11-09' || xinhua.city) {
    throw new Error('Xinhua feature record is missing, mistyped, or assigned a city');
  }
  if (xinhua.img !== '/assets/images/xinhua-opc-cover.jpg' || xinhua.coverFit !== 'contain') {
    throw new Error('Xinhua feature cover must be the full local poster');
  }
  if (xinhua.title !== '“一人公司”火了，暂时风口还是未来趋势？') throw new Error('Xinhua feature title changed');
  if (xinhua.content.indexOf('来源：新华社微信公众号综合新华每日电讯') < 0 || xinhua.content.indexOf('点赞') >= 0 || xinhua.content.indexOf('mmbiz') >= 0 || xinhua.content.indexOf('qpic') >= 0) {
    throw new Error('Xinhua body is missing the source credit or still has WeChat chrome');
  }
  var figureSrcs = [];
  for (var xb = 0; xb < xinhua.blocks.length; xb++) {
    if (xinhua.blocks[xb].type === 'figure') figureSrcs.push(xinhua.blocks[xb].src);
  }
  if (figureSrcs.join(',') !== '/assets/images/xinhua-opc-section-1.jpg,/assets/images/xinhua-opc-section-2.jpg,/assets/images/xinhua-opc-section-3.jpg,/assets/images/xinhua-opc-section-4.jpg') {
    throw new Error('Xinhua section figures are missing or out of order');
  }
  if (xinhua.blocks[0].body.indexOf('以AI为底座的超级个体大量涌现') < 0 || xinhua.blocks[1].type !== 'figure') {
    throw new Error('First section figure is not in flow after its heading');
  }
  var xinhuaCard = news.toListCard(xinhua, zh, false);
  if (xinhuaCard.meta.indexOf('全国') >= 0 || xinhuaCard.meta.indexOf('来源：新华社') < 0 || xinhuaCard.meta.indexOf('资讯类型：特稿') < 0 || xinhuaCard.coverPosition !== 'top' || xinhuaCard.tags.length) {
    throw new Error('Xinhua card should hide the empty city and show source plus 特稿');
  }
  var xinhuaDetail = news.toDetail(xinhua, zh, false);
  if (xinhuaDetail.coverFit !== 'contain' || xinhuaDetail.hideCover || xinhuaDetail.favoriteKey !== 'news:11' || xinhuaDetail.actions[1].label !== '分享') {
    throw new Error('Xinhua detail cover or actions are wrong');
  }
  if (!newsFeed[1] || newsFeed[1].entity.id !== 11) throw new Error('Home 资讯 filter does not show the Xinhua feature near the top');
  if (news.listByCity('广州').length < 2 || news.listByCity('北京').length || news.listByCity('香港')[0].id !== 10 || news.listByCity('上海').length) {
    throw new Error('City filter broke existing news');
  }
  if (!activity.listByCity('北京').length || activity.listByCity('北京')[0].id !== 109) {
    throw new Error('北京 activity filter missed the salon');
  }
  var mixed = feed.homeFeed('all');
  var mixedHasSalonActivity = false;
  var mixedHasSalonNews = false;
  for (var mx = 0; mx < mixed.length; mx++) {
    if (mixed[mx].entity && mixed[mx].entity.title && mixed[mx].entity.title.indexOf('让社区活起来') >= 0) {
      if (mixed[mx].kind === 'activity') mixedHasSalonActivity = true;
      if (mixed[mx].kind === 'news') mixedHasSalonNews = true;
    }
  }
  if (!mixedHasSalonActivity || mixedHasSalonNews) {
    throw new Error('Home 全部 must keep the salon as an activity only');
  }
  var project = require('../models/project');
  var infoSub = require('../models/info-subcategory');
  var tasks = project.list();
  if (tasks.length !== 10) throw new Error('Outsourcing list must have 10 tasks');
  var prices = {};
  for (var p = 0; p < tasks.length; p++) {
    if (!tasks[p].title || !tasks[p].price) throw new Error('Outsourcing task is missing a title or price');
    if (prices[tasks[p].price]) throw new Error('Outsourcing prices must stay distinct');
    prices[tasks[p].price] = true;
    if (tasks[p].source !== '猪八戒' || tasks[p].category !== '网站开发') {
      throw new Error('Outsourcing source or category changed');
    }
  }
  if (tasks[0].title !== '网站建设WordPress开发Shopify建站' || tasks[0].price !== '¥100' || tasks[9].price !== '¥9000') {
    throw new Error('Outsourcing titles or prices do not match the indexed list');
  }
  if (infoSub.DEFAULT !== 'news' || infoSub.KEYS.join(',') !== 'news,interview,events,community') {
    throw new Error('Info sub-categories are not news, interview, events, community');
  }
  var infoNews = news.listByArticleTypes(['新闻', '特稿']);
  var sawFeature = false;
  for (var inf = 0; inf < infoNews.length; inf++) {
    if (infoNews[inf].articleType === '访谈') throw new Error('新闻 sub-category included an interview');
    if (infoNews[inf].id === 11) sawFeature = true;
  }
  if (!sawFeature) throw new Error('特稿 must stay inside the 新闻 sub-category');
  if (!news.listByType('访谈').length || news.listByType('访谈')[0].id !== 10) {
    throw new Error('访谈 sub-category no longer leads with the interview');
  }
  var newestCommunity = community.listNewest();
  if (!newestCommunity.length || newestCommunity[0].id !== 19 || newestCommunity[newestCommunity.length - 1].id !== 1) {
    throw new Error('资讯 community list is not newest id first');
  }
  if (zh.tab_community !== '工作' || zh.tab_project !== '项目' || zh.jobs !== '工作' || zh.info_news !== '新闻') {
    throw new Error('Work tab or 资讯 sub-category labels are wrong');
  }
}

function copyTree(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  fs.readdirSync(src).forEach(function (name) {
    var from = path.join(src, name);
    var to = path.join(dest, name);
    if (fs.statSync(from).isDirectory()) copyTree(from, to);
    else fs.copyFileSync(from, to);
  });
}

function copyPreviewAssets() {
  if (fs.existsSync(path.join(root, 'assets', 'placeholders'))) {
    throw new Error('Remove assets/placeholders before building the preview');
  }
  var dest = path.join(root, 'preview', 'assets');
  fs.rmSync(dest, { recursive: true, force: true });
  copyTree(path.join(root, 'assets', 'images'), path.join(dest, 'images'));
  copyTree(path.join(root, 'assets', 'tab'), path.join(dest, 'tab'));
  copyTree(path.join(root, 'assets', 'icons'), path.join(dest, 'icons'));
  var videoDir = path.join(root, 'assets', 'video');
  if (fs.existsSync(videoDir)) copyTree(videoDir, path.join(dest, 'video'));
  [
    'images/banner-home.jpg',
    'images/picsum-1015.jpg',
    'images/picsum-1016.jpg',
    'images/picsum-1018.jpg',
    'images/picsum-1019.jpg',
    'images/picsum-1020.jpg',
    'images/picsum-1021.jpg',
    'images/picsum-1022.jpg',
    'images/picsum-1023.jpg',
    'images/event-shanghai-community-live.jpg',
    'images/article-img-1.jpg',
    'images/article-img-2.jpg',
    'images/article-img-3.jpg',
    'images/interview-poster.jpg',
    'images/xinhua-opc-cover.jpg',
    'images/xinhua-opc-section-1.jpg',
    'images/xinhua-opc-section-2.jpg',
    'images/xinhua-opc-section-3.jpg',
    'images/xinhua-opc-section-4.jpg',
    'video/interview-liang-wenjie-web.mp4',
    'tab/home.png',
    'tab/home-active.png',
    'icons/member-person.svg',
    'icons/member-enterprise.svg'
  ].forEach(function (rel) {
    if (!fs.existsSync(path.join(dest, rel))) throw new Error('Missing copied asset ' + rel);
  });
  if (fs.existsSync(path.join(dest, 'placeholders'))) {
    throw new Error('Preview still contains placeholders');
  }
}

function main() {
  assertModels();
  var bundled = bundle();
  var required = [
    'models/news.js',
    'models/job.js',
    'models/activity.js',
    'models/community.js',
    'models/feed-item.js',
    'data/news.js',
    'data/jobs.js',
    'data/activities.js',
    'data/communities.js',
    'locale/i18n.js'
  ];
  for (var i = 0; i < required.length; i++) {
    if (bundled.files.indexOf(required[i]) < 0) {
      throw new Error('Bundle is missing ' + required[i]);
    }
  }
  copyPreviewAssets();
  var css = fs.readFileSync(cssFile, 'utf8');
  var js = bundled.js.replace(/<\/script/gi, '<\\/script');
  var html = [
    '<!DOCTYPE html>',
    '<!-- Generated by npm run preview:build. Do not edit by hand. -->',
    '<html lang="zh-CN">',
    '<head>',
    '<meta charset="UTF-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
    '<meta name="robots" content="noindex">',
    '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 16 16\'%3E%3Crect width=\'16\' height=\'16\' rx=\'3\' fill=\'%23e84a5f\'/%3E%3C/svg%3E">',
    '<title>OPCGBA 原型预览</title>',
    '<style>',
    css,
    '</style>',
    '</head>',
    '<body>',
    '<div class="phone" id="phone">',
    '  <div class="status-bar"><span>9:41</span><span>OPCGBA</span><span>●●● 100%</span></div>',
    '  <div class="nav-bar">',
    '    <button type="button" class="back" id="nav-back" data-action="back" hidden>‹</button>',
    '    <span id="nav-title">首页</span>',
    '  </div>',
    '  <div class="content" id="content"></div>',
    '  <div class="tab-bar" id="tab-bar">',
    '    <button type="button" class="tab-item active" data-action="tab" data-tab="home"><img alt="" data-icon="home" src="assets/tab/home.png"><span data-label="home">首页</span></button>',
    '    <button type="button" class="tab-item" data-action="tab" data-tab="news"><img alt="" data-icon="news" src="assets/tab/news.png"><span data-label="news">资讯</span></button>',
    '    <button type="button" class="tab-item" data-action="tab" data-tab="community"><img alt="" data-icon="community" src="assets/tab/community.png"><span data-label="community">工作</span></button>',
    '    <button type="button" class="tab-item" data-action="tab" data-tab="mine"><img alt="" data-icon="mine" src="assets/tab/mine.png"><span data-label="mine">我的</span></button>',
    '  </div>',
    '  <div class="action-bar" id="action-bar" hidden>',
    '    <button type="button" class="btn btn-primary" id="action-btn-1"></button>',
    '    <button type="button" class="btn btn-primary" id="action-btn-2"></button>',
    '  </div>',
    '  <div class="toast" id="toast"></div>',
    '  <input id="id-file" type="file" accept="image/*" aria-hidden="true">',
    '</div>',
    '<script>',
    'var wx = (function () {',
    '  var memory = {};',
    '  return {',
    '    getStorageSync: function (key) {',
    '      if (Object.prototype.hasOwnProperty.call(memory, key)) return memory[key];',
    '      try {',
    '        var raw = localStorage.getItem(key);',
    '        if (!raw) return "";',
    '        return JSON.parse(raw);',
    '      } catch (err) {',
    '        return "";',
    '      }',
    '    },',
    '    setStorageSync: function (key, value) {',
    '      memory[key] = value;',
    '      try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) {}',
    '    },',
    '    setTabBarItem: function () {}',
    '  };',
    '})();',
    js,
    '</script>',
    '</body>',
    '</html>',
    ''
  ].join('\n');
  if (/src="https?:|href="https?:|\.\.\/assets\/|picsum\.photos|meetup\.com|placeholders\/|join\.jpg|\/p[1-8]\.jpg|chinadaily|facebook\.com|fbcdn|mmbiz|qpic/i.test(html)) {
    throw new Error('Preview HTML should stay inside preview/ and off the network');
  }
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, html);
  var script = html.split('<script>')[1].split('</script>')[0];
  var checkFile = path.join(os.tmpdir(), 'opcgba-preview-check.js');
  fs.writeFileSync(checkFile, script);
  childProcess.execFileSync(process.execPath, ['--check', checkFile], { stdio: 'inherit' });
  console.log('Wrote ' + path.relative(root, outFile) + ' (' + bundled.files.length + ' modules)');
}

main();
