/* Browser shell. Lists, details, favorites, and copy come from the mini program modules. */
var news = require('../../models/news');
var activity = require('../../models/activity');
var community = require('../../models/community');
var job = require('../../models/job');
var project = require('../../models/project');
var infoSub = require('../../models/info-subcategory');
var promo = require('../../models/promo');
var city = require('../../models/city');
var profileModel = require('../../models/profile');
var feed = require('../../services/feed-service');
var favoriteStore = require('../../services/favorite-store');
var session = require('../../services/session-store');
var locale = require('../../services/locale-store');
var labels = require('../../locale/labels');
var covers = require('../../utils/covers');

var state = {
  routeKey: '',
  homeFilter: 'all',
  newsCity: '全部',
  communityTab: 'project',
  infoTab: 'news',
  communityCity: '全部',
  jobsCity: '全部',
  expanded: {},
  profileForm: null,
  verifyForm: null,
  enterpriseForm: null,
  loginSheet: false,
  loginAgreed: false,
  timer: null,
  toastTimer: null,
  detailView: null,
  sheet: '',
  contact: null,
  chat: null
};

var MODELS = {
  news: news,
  activity: activity,
  community: community,
  job: job
};

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function asset(src) {
  if (!src) return '';
  if (src.indexOf('/assets/') === 0) return 'assets/' + src.slice('/assets/'.length);
  return src;
}

function parseRoute() {
  var raw = (location.hash || '').replace(/^#/, '');
  var parts = raw.split('/').filter(function (part) { return part; });
  var name = parts[0] || 'community';
  var known = {
    home: 1, news: 1, community: 1, mine: 1, activity: 1, job: 1, project: 1,
    profile: 1, verify: 1, membership: 1, enterprise: 1, favorites: 1, fbti: 1, join: 1, language: 1
  };
  if (!known[name]) name = 'home';
  return { name: name, id: parts[1] || '' };
}

function isRoot(route) {
  if (state.chat) return false;
  if (route.name === 'home' || route.name === 'mine') return true;
  if ((route.name === 'news' || route.name === 'community') && !route.id) return true;
  return false;
}

function detailKind(route) {
  if (state.chat) return '';
  if (!route.id) return '';
  if (route.name === 'news' || route.name === 'activity' || route.name === 'community' || route.name === 'job') return route.name;
  return '';
}

function titleFor(route, t) {
  if (state.chat) return t.chat_title;
  if (route.name === 'home') return t.tab_home;
  if (route.name === 'news') return route.id ? t.nav_detail : t.tab_news;
  if (route.name === 'community') return route.id ? t.nav_detail : t.tab_community;
  if (route.name === 'activity' || route.name === 'job' || route.name === 'project') return t.nav_detail;
  if (route.name === 'mine') return t.tab_mine;
  if (route.name === 'profile') return t.nav_edit;
  if (route.name === 'verify') return t.nav_verify;
  if (route.name === 'membership') return t.member_choose;
  if (route.name === 'enterprise') return t.nav_enterprise;
  if (route.name === 'favorites') return route.id ? t.nav_fav_list : t.nav_fav;
  if (route.name === 'fbti') return t.nav_fbti;
  if (route.name === 'join') return t.nav_join;
  if (route.name === 'language') return t.language;
  return 'OPCGBA';
}

function toast(message) {
  var el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.className = 'toast show';
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(function () {
    el.className = 'toast';
  }, 1600);
}

function go(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

function emptyHtml(t) {
  return '<div class="empty">' + esc(t.empty) + '</div>';
}

function tagsHtml(tags, colored) {
  if (!tags || !tags.length) return '';
  var palette = ['tag-primary', 'tag-blue', 'tag-green', 'tag-orange', 'tag-purple'];
  var html = '<div class="' + (colored ? '' : 'mini-tags') + '">';
  for (var i = 0; i < tags.length; i++) {
    var cls = colored ? 'detail-tag ' + palette[i % palette.length] : 'tag';
    html += '<span class="' + cls + '">' + esc(tags[i]) + '</span>';
  }
  html += '</div>';
  return html;
}

function factsHtml(view) {
  var facts = view.facts || [];
  var html = '';
  for (var i = 0; i < facts.length; i++) {
    if (!facts[i].value) continue;
    html += '<div class="fact">' + esc(facts[i].label) + esc(facts[i].value) + '</div>';
  }
  return html;
}

function cardHtml(view) {
  var favClass = view.favored ? 'fav-btn active' : 'fav-btn';
  var heart = '<span class="' + favClass + '" data-action="fav" data-key="' + esc(view.favoriteKey) + '">♥</span>';
  if (view.layout === 'horizontal') {
    var chips = '';
    var list = view.chips || [];
    for (var i = 0; i < list.length; i++) chips += '<span class="tag">' + esc(list[i].text) + '</span>';
    return '<div class="card card-row" data-action="open" data-kind="' + esc(view.kind) + '" data-id="' + esc(view.id) + '">'
      + '<img class="row-img" src="' + esc(asset(view.cover)) + '" alt="">'
      + '<div class="row-body"><div class="card-title sm">' + esc(view.title) + '</div>'
      + '<div class="card-desc sm">' + esc(view.description) + '</div>'
      + factsHtml(view)
      + '<div class="mini-tags">' + chips + '</div></div>'
      + heart + '</div>';
  }
  if (view.layout === 'job') {
    var jobBadge = view.jobBadge
      ? '<span class="job-type ' + esc(view.jobBadge) + '">' + esc(view.jobBadgeLabel) + '</span>'
      : '';
    return '<div class="card card-job" data-action="open" data-kind="' + esc(view.kind) + '" data-id="' + esc(view.id) + '">'
      + '<div class="card-body"><div class="card-title"><span>' + esc(view.title) + '</span>' + jobBadge + '</div>'
      + '<div class="card-meta"><span class="meta-text">' + esc(view.description) + '</span>' + heart + '</div>'
      + '<div class="card-desc">' + esc(view.meta) + '</div></div></div>';
  }
  if (view.layout === 'cover') {
    var coverImg = view.coverPosition === 'top'
      ? '<div class="card-img-frame"><img class="card-img" src="' + esc(asset(view.cover)) + '" alt=""></div>'
      : '<img class="card-img" src="' + esc(asset(view.cover)) + '" alt="">';
    return '<div class="card" data-action="open" data-kind="' + esc(view.kind) + '" data-id="' + esc(view.id) + '">'
      + coverImg
      + '<div class="card-body"><div class="card-title">' + esc(view.title) + '</div>'
      + '<div class="card-meta"><span class="meta-text">' + esc(view.meta) + '</span>' + heart + '</div>'
      + '<div class="card-desc">' + esc(view.description) + '</div></div></div>';
  }
  var badge = '';
  if (view.jobBadge) badge = ' <span class="job-type ' + esc(view.jobBadge) + '">' + esc(view.jobBadgeLabel) + '</span>';
  var extra = view.extra ? ' ' + esc(view.extra) : '';
  return '<div class="card" data-action="open" data-kind="' + esc(view.kind) + '" data-id="' + esc(view.id) + '">'
    + '<div class="card-body"><div class="card-title">' + esc(view.title) + '</div>'
    + '<div class="card-meta"><span class="meta-text">' + esc(view.meta) + badge + '</span>' + heart + '</div>'
    + '<div class="card-desc">' + esc(view.description) + extra + '</div>'
    + tagsHtml(view.tags, false)
    + '</div></div>';
}

function cityFilter(scope, current, t) {
  var expanded = !!state.expanded[scope];
  var keys = expanded ? city.ALL : city.MAIN;
  var html = '<div class="filter-wrap">';
  html += expanded ? '<div class="city-grid">' : '<div class="filter-row">';
  for (var i = 0; i < keys.length; i++) {
    var key = keys[i];
    html += '<button type="button" class="filter-btn' + (current === key ? ' active' : '') + '" data-action="city" data-scope="' + scope + '" data-city="' + esc(key) + '">'
      + esc(t['city_' + key] || key) + '</button>';
  }
  if (!expanded) {
    var moreOn = city.MAIN.indexOf(current) < 0 ? ' more-on' : '';
    html += '<button type="button" class="more-btn' + moreOn + '" data-action="toggle-cities" data-scope="' + scope + '">' + esc(t.more) + ' ▾</button>';
  } else {
    html += '<button type="button" class="more-btn" data-action="toggle-cities" data-scope="' + scope + '">' + esc(t.collapse) + ' ▴</button>';
  }
  html += '</div></div>';
  return html;
}

function richText(value) {
  return esc(value).replace(/\n/g, '<br>');
}

function detailShell(view, body) {
  var cover = '';
  if (!view.hideCover) {
    var fit = view.coverFit === 'contain' ? ' detail-img contain' : ' detail-img';
    cover = '<img class="' + fit.trim() + '" src="' + esc(asset(view.cover)) + '" alt="">';
  }
  return '<div class="detail-page" data-template="' + esc(view.template || view.kind) + '">' + cover
    + '<div class="detail-body"><div class="title-wrap"><span class="fav-btn' + (view.favored ? ' active' : '') + '" data-action="fav" data-key="' + esc(view.favoriteKey) + '">♥</span>'
    + '<div class="detail-title">' + esc(view.title) + '</div></div>'
    + body
    + '</div></div>';
}

function metaHtml(view) {
  var metas = '';
  var rows = view.metas || [];
  for (var i = 0; i < rows.length; i++) {
    metas += '<div class="detail-meta">' + esc(rows[i].label) + esc(rows[i].value) + '</div>';
  }
  return metas;
}

function videoHtml(view) {
  if (!view.video || !view.video.src) return '';
  var poster = view.video.poster ? ' poster="' + esc(asset(view.video.poster)) + '"' : '';
  return '<video class="detail-video" controls playsinline webkit-playsinline preload="metadata" src="' + esc(asset(view.video.src)) + '"' + poster + '></video>';
}

function figuresHtml(view) {
  var figs = view.figures || [];
  if (!figs.length) return '';
  var html = '<div class="detail-figures">';
  for (var i = 0; i < figs.length; i++) {
    html += '<figure class="detail-figure"><img src="' + esc(asset(figs[i].src)) + '" alt=""><figcaption>' + esc(figs[i].caption) + '</figcaption></figure>';
  }
  return html + '</div>';
}

function blocksHtml(view) {
  var blocks = view.blocks || [];
  if (!blocks.length) {
    return '<div class="detail-content">' + richText(view.content) + '</div>' + figuresHtml(view);
  }
  var html = '';
  for (var i = 0; i < blocks.length; i++) {
    var block = blocks[i];
    if (block.type === 'figure') {
      var caption = block.caption ? '<figcaption>' + esc(block.caption) + '</figcaption>' : '';
      html += '<figure class="detail-figure" data-figure="' + esc(block.src) + '"><img src="' + esc(asset(block.src)) + '" alt="">' + caption + '</figure>';
    } else {
      html += '<div class="detail-content">' + richText(block.body) + '</div>';
    }
  }
  return html;
}

function newsDetailHtml(view) {
  return detailShell(view, metaHtml(view) + videoHtml(view) + blocksHtml(view));
}

function activityDetailHtml(view) {
  return detailShell(view, metaHtml(view) + tagsHtml(view.tags, true) + '<div class="detail-content">' + richText(view.content) + '</div>');
}

function communityDetailHtml(view, t) {
  var sections = view.sections || [];
  var html = tagsHtml(view.tags, true);
  for (var i = 0; i < sections.length; i++) {
    var section = sections[i];
    var map = section.map
      ? ' <button type="button" class="map-btn" data-action="map">' + esc(t.map) + '</button>'
      : '';
    html += '<div class="section-block" data-section="' + esc(section.key) + '"><h3>' + esc(section.title) + '</h3><p>'
      + richText(section.body) + map + '</p></div>';
  }
  return detailShell(view, html);
}

function jobDetailHtml(view, t) {
  var html = '';
  if (view.company) {
    var badge = '<span class="job-type ' + esc(view.company.employmentType) + '">' + esc(view.company.employmentLabel) + '</span>';
    html += '<div class="company-card"><div class="company-logo">' + esc(view.company.initial) + '</div>'
      + '<div class="company-info"><div class="company-name">' + esc(view.company.name) + '</div>'
      + '<div class="company-meta">' + esc(view.company.field) + ' · ' + esc(view.company.cityLabel)
      + ' <span class="cert-tag cert-deposit">' + esc(view.company.depositLabel) + '</span></div></div></div>';
    html += '<div class="detail-meta">' + badge + '</div>';
  }
  html += metaHtml(view);
  html += tagsHtml(view.tags, true);
  html += '<div class="detail-content">';
  var jd = view.jd || [];
  for (var i = 0; i < jd.length; i++) {
    html += '<div class="jd-block" data-jd="' + esc(jd[i].key) + '">';
    if (jd[i].title) html += '<strong>' + esc(jd[i].title) + '</strong>';
    html += richText(jd[i].body) + '</div>';
  }
  html += '</div>';
  if (view.phone) {
    html += '<button type="button" class="contact-btn" data-action="phone" data-phone="' + esc(view.phone) + '">' + esc(t.phone_contact) + '</button>';
  }
  return detailShell(view, html);
}

function detailHtml(view, t) {
  if (view.template === 'community') return communityDetailHtml(view, t);
  if (view.template === 'job') return jobDetailHtml(view, t);
  if (view.template === 'activity') return activityDetailHtml(view);
  return newsDetailHtml(view);
}

function homePage(t) {
  var filters = [
    { key: 'all', label: t.filter_all },
    { key: 'news', label: t.filter_news },
    { key: 'interview', label: t.filter_interview },
    { key: 'feature', label: t.filter_feature },
    { key: 'activity', label: t.filter_activity },
    { key: 'job', label: t.filter_job },
    { key: 'other', label: t.filter_other }
  ];
  var cards = feed.homeCards(state.homeFilter, t);
  var html = '<div class="page" data-page="home"><div class="banner">'
    + '<img class="banner-photo" src="' + esc(asset(covers.banner)) + '" alt="">'
    + '<div class="banner-shade"></div>'
    + '<div class="banner-text"><div class="banner-title">'
    + esc(t.banner_title) + '</div><div class="banner-sub">' + esc(t.banner_sub) + '</div></div></div>';
  html += '<div class="home-filters">';
  for (var i = 0; i < filters.length; i++) {
    var item = filters[i];
    html += '<button type="button" class="filter-btn' + (state.homeFilter === item.key ? ' active' : '') + '" data-action="home-filter" data-filter="' + item.key + '">' + esc(item.label) + '</button>';
  }
  html += '</div>';
  for (var c = 0; c < cards.length; c++) html += cardHtml(cards[c]);
  if (!cards.length) html += emptyHtml(t);
  html += '</div>';
  return html;
}

function newsPage(t) {
  var sub = infoSub.isKey(state.infoTab) ? state.infoTab : infoSub.DEFAULT;
  var tabs = [
    { key: 'news', label: t.info_news },
    { key: 'interview', label: t.info_interview },
    { key: 'events', label: t.info_events },
    { key: 'community', label: t.info_community }
  ];
  var html = '<div class="page" data-page="news"><div class="sub-tabs">';
  for (var i = 0; i < tabs.length; i++) {
    html += '<button type="button" class="sub-tab' + (sub === tabs[i].key ? ' active' : '') + '" data-action="subtab" data-scope="info" data-tab="' + tabs[i].key + '">' + esc(tabs[i].label) + '</button>';
  }
  html += '</div>';
  var records = [];
  var model = news;
  if (sub === 'interview') records = news.listByType('访谈');
  else if (sub === 'events') {
    records = activity.list();
    model = activity;
  } else if (sub === 'community') {
    records = community.listNewest();
    model = community;
  } else records = news.listByArticleTypes(['新闻', '特稿']);
  if (!records.length) html += emptyHtml(t);
  for (var n = 0; n < records.length; n++) {
    html += cardHtml(model.toListCard(records[n], t, favoriteStore.has(model.favoriteKeyOf(records[n].id))));
  }
  html += '</div>';
  return html;
}

function projectCardHtml(entity) {
  return '<div class="card project-card" data-action="open" data-kind="project" data-id="' + esc(entity.id) + '">'
    + '<div class="card-body"><div class="project-row"><div class="card-title">' + esc(entity.title) + '</div>'
    + '<div class="project-price">' + esc(entity.price) + '</div></div>'
    + '<div class="card-meta"><span class="meta-text">' + esc(entity.source + ' · ' + entity.category) + '</span></div></div></div>';
}

function projectDetailPage(id, t) {
  var entity = project.getById(id);
  if (!entity) return '<div class="page" data-page="project-detail">' + emptyHtml(t) + '</div>';
  return '<div class="page" data-page="project-detail"><div class="project-detail"><div class="card-title">' + esc(entity.title) + '</div>'
    + '<div class="project-price">' + esc(entity.price) + '</div>'
    + '<div class="readonly-line">' + esc(entity.source) + '</div>'
    + '<div class="readonly-line">' + esc(entity.category) + '</div></div></div>';
}

function communityPage(t) {
  var html = '<div class="page" data-page="community"><div class="sub-tabs">'
    + '<button type="button" class="sub-tab' + (state.communityTab === 'project' ? ' active' : '') + '" data-action="subtab" data-scope="work" data-tab="project">' + esc(t.tab_project) + '</button>'
    + '<button type="button" class="sub-tab' + (state.communityTab === 'jobs' ? ' active' : '') + '" data-action="subtab" data-scope="work" data-tab="jobs">' + esc(t.jobs) + '</button>'
    + '</div>';
  if (state.communityTab === 'jobs') {
    var jobs = job.listForBoard(state.jobsCity);
    html += cityFilter('jobs', state.jobsCity, t);
    if (!jobs.length) html += emptyHtml(t);
    for (var j = 0; j < jobs.length; j++) {
      html += cardHtml(job.toListCard(jobs[j], t, favoriteStore.has(job.favoriteKeyOf(jobs[j].id))));
    }
  } else {
    var tasks = project.list();
    if (!tasks.length) html += emptyHtml(t);
    for (var i = 0; i < tasks.length; i++) html += projectCardHtml(tasks[i]);
  }
  html += '</div>';
  return html;
}

function detailPage(kind, id, t) {
  var model = MODELS[kind];
  var pageName = kind + '-detail';
  var entity = model.getById(id);
  if (!entity) return '<div class="page" data-page="' + pageName + '">' + emptyHtml(t) + '</div>';
  var view = model.toDetail(entity, t, favoriteStore.has(model.favoriteKeyOf(entity.id)));
  return '<div data-page="' + pageName + '">' + detailHtml(view, t) + '</div>';
}

function badge(status, t) {
  if (status === 'verified') return '<span class="badge ok">' + esc(t.verified) + '</span>';
  if (status === 'pending') return '<span class="badge pending">' + esc(t.pending) + '</span>';
  return '';
}

function minePage(t) {
  var account = session.getState();
  var profile = account.profile;
  var status = profileModel.statusOf(profile);
  var lang = locale.getLang();
  var langLabel = lang === 'en' ? 'English' : (lang === 'zh-TW' ? '繁體中文' : '简体中文');
  var html = '<div class="page" data-page="mine"><div class="profile-header"><div class="avatar">'
    + (account.isLoggedIn ? '👤' : '🔒') + '</div><div class="who"><div class="name-row"><span>'
    + esc(account.isLoggedIn ? profile.nickname : t.not_login) + '</span>'
    + (account.isLoggedIn ? badge(status, t) : '')
    + '</div><div class="sub">'
    + esc(account.isLoggedIn ? profile.phone + ' · ' + labels.cityLabel(profile.city, t) : t.login_more)
    + '</div></div>';
  if (account.isLoggedIn) {
    html += '<button type="button" class="login-btn" data-action="logout">' + esc(t.logout) + '</button>';
  } else {
    html += '<button type="button" class="login-btn" data-action="login">' + esc(t.wx_login) + '</button>';
  }
  html += '</div>';
  if (account.isLoggedIn) {
    html += '<div class="section-title">' + esc(t.my_services) + '</div><div class="menu-card">'
      + '<button type="button" class="menu-item" data-action="go" data-hash="#/profile"><span class="menu-icon">✏️</span><span class="menu-text">' + esc(t.edit_profile) + '</span><span class="arrow">›</span></button>'
      + '<button type="button" class="menu-item" data-action="go" data-hash="#/membership"><span class="menu-icon">🪪</span><span class="menu-text">' + esc(t.verify) + '</span>' + badge(status, t) + '<span class="arrow">›</span></button>'
      + '<button type="button" class="menu-item" data-action="go" data-hash="#/favorites"><span class="menu-icon">⭐</span><span class="menu-text">' + esc(t.my_fav) + '</span><span class="arrow">›</span></button>'
      + '</div>';
  }
  html += '<div class="section-title">' + esc(t.more_services) + '</div><div class="menu-card">'
    + '<button type="button" class="menu-item" data-action="go" data-hash="#/fbti"><span class="menu-icon">✦</span><span class="menu-text">' + esc(t.my_fbti) + '</span><span class="menu-hint">' + esc(t.fbti_hint) + '</span><span class="arrow">›</span></button>'
    + '<button type="button" class="menu-item" data-action="go" data-hash="#/join"><span class="menu-icon">👥</span><span class="menu-text">' + esc(t.join_opc) + '</span><span class="arrow">›</span></button>'
    + '<button type="button" class="menu-item" data-action="go" data-hash="#/language"><span class="menu-icon">🌐</span><span class="menu-text">' + esc(t.language) + '</span><span class="menu-extra">' + esc(langLabel) + '</span><span class="arrow">›</span></button>'
    + '</div></div>';
  return html;
}

function ensureProfileForm() {
  if (state.profileForm) return state.profileForm;
  var profile = session.getState().profile;
  state.profileForm = {
    nickname: profile.nickname,
    phone: profile.phone,
    city: profile.city,
    interests: profile.interests.slice()
  };
  return state.profileForm;
}

function profilePage(t) {
  var form = ensureProfileForm();
  var options = profileModel.INTEREST_OPTIONS;
  var tags = '';
  for (var i = 0; i < options.length; i++) {
    var on = form.interests.indexOf(options[i]) >= 0;
    tags += '<button type="button" class="interest-tag' + (on ? ' selected' : '') + '" data-action="interest" data-index="' + i + '">' + esc(options[i]) + '</button>';
  }
  return '<div class="page" data-page="profile">'
    + '<div class="form-group"><label class="form-label">' + esc(t.nickname) + '</label><input class="form-input" data-field="nickname" value="' + esc(form.nickname) + '" maxlength="32"></div>'
    + '<div class="form-group"><label class="form-label">' + esc(t.phone) + '</label><input class="form-input" value="' + esc(form.phone) + '" disabled></div>'
    + '<div class="form-group"><label class="form-label">' + esc(t.city) + '</label>' + cityFilter('profile', form.city, t) + '</div>'
    + '<div class="form-group"><label class="form-label">' + esc(t.interests) + '</label><div class="interest-tags">' + tags + '</div></div>'
    + '<button type="button" class="btn btn-primary btn-block" data-action="save-profile">' + esc(t.save) + '</button></div>';
}

function ensureVerifyForm() {
  if (!state.verifyForm) {
    var profile = session.getState().profile;
    var verification = profile.verification;
    state.verifyForm = {
      realName: verification.realName || '',
      idNumber: verification.idNumber || '',
      idType: verification.idType || 'cn_id',
      idPhoto: verification.idPhoto || '',
      idUploaded: !!verification.idUploaded
    };
  }
  var current = session.getState().profile;
  state.verifyForm.phone = current.phone;
  state.verifyForm.status = profileModel.statusOf(current);
  state.verifyForm.locked = state.verifyForm.status !== 'none';
  return state.verifyForm;
}

function docSelect(field, value, options, locked) {
  var html = '<select class="form-input" data-field="' + field + '"' + (locked ? ' disabled' : '') + '>';
  for (var i = 0; i < options.length; i++) {
    html += '<option value="' + esc(options[i].key) + '"' + (value === options[i].key ? ' selected' : '') + '>' + esc(options[i].label) + '</option>';
  }
  return html + '</select>';
}

function personalDocTypes(t) {
  return [
    { key: 'cn_id', label: t.doc_cn_id },
    { key: 'cn_passport', label: t.doc_cn_passport },
    { key: 'hk_id', label: t.doc_hk_id },
    { key: 'mo_id', label: t.doc_mo_id }
  ];
}

function orgDocTypes(t) {
  return [
    { key: 'cn_license', label: t.org_cn_license },
    { key: 'hk_br', label: t.org_hk_br },
    { key: 'mo_license', label: t.org_mo_license }
  ];
}

function labelOf(options, key) {
  for (var i = 0; i < options.length; i++) {
    if (options[i].key === key) return options[i].label;
  }
  return options[0] ? options[0].label : '';
}

function verifyPage(t) {
  var form = ensureVerifyForm();
  var types = personalDocTypes(t);
  var statusText = form.status === 'verified' ? t.verified : (form.status === 'pending' ? t.pending : t.unverified);
  var photo = form.idPhoto
    ? '<img class="id-preview" src="' + esc(form.idPhoto) + '" alt="">'
    : esc(form.idUploaded ? t.uploaded_id : t.upload_id);
  var submit = form.locked ? '' : '<button type="button" class="btn btn-primary btn-block" data-action="submit-verify">' + esc(t.submit_verify) + '</button>';
  return '<div class="page" data-page="verify"><div class="status-line">' + esc(statusText) + '</div>'
    + '<div class="form-group"><label class="form-label">' + esc(t.real_name) + '</label><input class="form-input" data-field="realName" value="' + esc(form.realName) + '"' + (form.locked ? ' disabled' : '') + '></div>'
    + '<div class="form-group"><label class="form-label">' + esc(t.id_type) + '</label>' + docSelect('idType', form.idType, types, form.locked) + '</div>'
    + '<div class="form-group"><label class="form-label">' + esc(t.id_number) + '</label><input class="form-input" data-field="idNumber" value="' + esc(form.idNumber) + '" placeholder="' + esc(t.id_number) + '"' + (form.locked ? ' disabled' : '') + '></div>'
    + '<div class="form-group"><label class="form-label">' + esc(t.phone) + '</label><input class="form-input" value="' + esc(form.phone) + '" disabled></div>'
    + '<div class="form-group"><label class="form-label">' + esc(t.id_photo) + '</label><div class="id-upload' + (form.idUploaded ? ' uploaded' : '') + '" data-action="pick-photo">' + photo + '</div></div>'
    + submit + '</div>';
}

function membershipPage(t) {
  return '<div class="page" data-page="membership">'
    + '<button type="button" class="member-option" data-action="go" data-hash="#/verify"><img class="member-icon" src="' + esc(asset('/assets/icons/member-person.svg')) + '" alt=""><span class="member-copy"><span class="member-name">' + esc(t.member_personal) + '</span><span class="member-desc">' + esc(t.member_personal_desc) + '</span></span></button>'
    + '<button type="button" class="member-option" data-action="go" data-hash="#/enterprise"><img class="member-icon" src="' + esc(asset('/assets/icons/member-enterprise.svg')) + '" alt=""><span class="member-copy"><span class="member-name">' + esc(t.member_enterprise) + '</span><span class="member-desc">' + esc(t.member_enterprise_desc) + '</span></span></button>'
    + '</div>';
}

function ensureEnterpriseForm() {
  if (!state.enterpriseForm) {
    var enterprise = session.getState().profile.enterprise;
    state.enterpriseForm = {
      docType: enterprise.docType || 'cn_license',
      phone: enterprise.phone || '',
      email: enterprise.email || ''
    };
  }
  return state.enterpriseForm;
}

function enterprisePage(t) {
  var saved = session.getState().profile.enterprise;
  var status = profileModel.enterpriseStatusOf(session.getState().profile);
  var types = orgDocTypes(t);
  if (status === 'pending') {
    return '<div class="page" data-page="enterprise"><div class="enterprise-wait">' + esc(t.enterprise_pending) + '</div>'
      + '<div class="demo-actions"><button type="button" class="demo-btn" data-action="enterprise-pass">' + esc(t.demo_pass) + '</button>'
      + '<button type="button" class="demo-btn" data-action="enterprise-fail">' + esc(t.demo_fail) + '</button></div></div>';
  }
  if (status === 'verified') {
    return '<div class="page" data-page="enterprise"><div class="status-line">' + esc(t.verified) + '</div>'
      + '<div class="readonly-line">' + esc(t.org_doc) + '：' + esc(labelOf(types, saved.docType)) + '</div>'
      + '<div class="readonly-line">' + esc(t.contact_phone) + '：' + esc(saved.phone) + '</div>'
      + '<div class="readonly-line">' + esc(t.contact_email) + '：' + esc(saved.email) + '</div></div>';
  }
  var form = ensureEnterpriseForm();
  var statusText = status === 'failed' ? t.enterprise_failed : t.unverified;
  return '<div class="page" data-page="enterprise"><div class="status-line">' + esc(statusText) + '</div>'
    + '<div class="form-group"><label class="form-label">' + esc(t.org_doc) + '</label>' + docSelect('docType', form.docType, types, false) + '</div>'
    + '<div class="form-group"><label class="form-label">' + esc(t.contact_phone) + '</label><input class="form-input" data-field="phone" value="' + esc(form.phone) + '"></div>'
    + '<div class="form-group"><label class="form-label">' + esc(t.contact_email) + '</label><input class="form-input" data-field="email" value="' + esc(form.email) + '"></div>'
    + '<button type="button" class="btn btn-primary btn-block" data-action="submit-enterprise">' + esc(t.submit_materials) + '</button></div>';
}

function favoritesPage(t) {
  var dirs = [
    { key: 'news', name: t.fav_news, icon: '📰' },
    { key: 'activity', name: t.fav_activity, icon: '📅' },
    { key: 'community', name: t.fav_community, icon: '📍' },
    { key: 'job', name: t.fav_job, icon: '💼' }
  ];
  var html = '<div class="page" data-page="favorites"><div class="menu-card">';
  for (var i = 0; i < dirs.length; i++) {
    html += '<button type="button" class="menu-item" data-action="go" data-hash="#/favorites/' + dirs[i].key + '"><span class="menu-icon">' + dirs[i].icon + '</span><span class="menu-text">' + esc(dirs[i].name) + '</span><span class="menu-extra">' + favoriteStore.count(dirs[i].key) + ' ' + esc(t.items) + '</span><span class="arrow">›</span></button>';
  }
  html += '</div></div>';
  return html;
}

function favListPage(kind, t) {
  var rows = favoriteStore.rows(kind, t);
  var html = '<div class="page" data-page="fav-list">';
  if (!rows.length) html += emptyHtml(t);
  for (var i = 0; i < rows.length; i++) {
    html += '<div class="simple-card" data-action="open" data-kind="' + esc(rows[i].kind) + '" data-id="' + esc(rows[i].id) + '"><div class="simple-title">' + esc(rows[i].title) + '</div><div class="simple-sub">' + esc(rows[i].subtitle) + '</div></div>';
  }
  html += '</div>';
  return html;
}

function fbtiPage(t) {
  var entity = promo.getById('fbti');
  return '<div class="page" data-page="fbti"><div class="simple-card"><div class="simple-title">' + esc(entity ? entity.title : '') + '</div><div class="simple-sub">' + esc(entity ? entity.summary : '') + '</div><div class="placeholder-box">' + esc(t.coming_soon) + '</div></div></div>';
}

function joinPage(t) {
  return '<div data-page="join" class="join"><div class="join-canvas">' + esc(t.join_placeholder) + '</div></div>';
}

function languagePage(t) {
  var current = locale.getLang();
  var options = [
    { id: 'zh-CN', label: '简体中文' },
    { id: 'en', label: 'English' },
    { id: 'zh-TW', label: '繁體中文' }
  ];
  var html = '<div class="page" data-page="language"><div class="menu-card">';
  for (var i = 0; i < options.length; i++) {
    var mark = current === options[i].id ? '<span class="check">✓</span>' : '<span class="arrow">›</span>';
    html += '<button type="button" class="menu-item" data-action="lang" data-lang="' + options[i].id + '"><span class="menu-text">' + esc(options[i].label) + '</span>' + mark + '</button>';
  }
  html += '</div></div>';
  return html;
}

function chatPage(t) {
  var msgs = state.chat || [];
  var html = '<div class="chat-page" data-page="agent-chat"><div class="chat-messages">';
  for (var i = 0; i < msgs.length; i++) {
    html += '<div class="chat-msg ' + esc(msgs[i].role) + '"><div class="chat-bubble">' + esc(msgs[i].text) + '</div></div>';
  }
  html += '</div><div class="chat-input-bar"><input class="chat-input" id="chat-input" placeholder="' + esc(t.chat_placeholder) + '">'
    + '<button type="button" class="btn chat-send" data-action="send-chat">' + esc(t.chat_send) + '</button></div></div>';
  return html;
}

function pageHtml(route, t) {
  if (state.chat) return chatPage(t);
  if (route.name === 'home') return homePage(t);
  if (route.name === 'news' && !route.id) return newsPage(t);
  if (route.name === 'news') return detailPage('news', route.id, t);
  if (route.name === 'community' && !route.id) return communityPage(t);
  if (route.name === 'community') return detailPage('community', route.id, t);
  if (route.name === 'project') return projectDetailPage(route.id, t);
  if (route.name === 'activity') return detailPage('activity', route.id, t);
  if (route.name === 'job') return detailPage('job', route.id, t);
  if (route.name === 'mine') return minePage(t);
  if (route.name === 'profile') return profilePage(t);
  if (route.name === 'verify') return verifyPage(t);
  if (route.name === 'membership') return membershipPage(t);
  if (route.name === 'enterprise') return enterprisePage(t);
  if (route.name === 'favorites' && !route.id) return favoritesPage(t);
  if (route.name === 'favorites') return favListPage(route.id, t);
  if (route.name === 'fbti') return fbtiPage(t);
  if (route.name === 'join') return joinPage(t);
  if (route.name === 'language') return languagePage(t);
  return homePage(t);
}

function needsLogin(route) {
  if (!session.getState().isLoggedIn && (route.name === 'profile' || route.name === 'verify' || route.name === 'membership' || route.name === 'enterprise' || route.name === 'favorites')) {
    return true;
  }
  return false;
}

function activeTab(route) {
  if (route.name === 'news') return 'news';
  if (route.name === 'community' || route.name === 'job' || route.name === 'project') return 'community';
  if (route.name === 'mine' || route.name === 'profile' || route.name === 'verify' || route.name === 'membership' || route.name === 'enterprise' || route.name === 'favorites' || route.name === 'fbti' || route.name === 'join' || route.name === 'language') return 'mine';
  return 'home';
}

function renderChrome(route, t) {
  document.documentElement.lang = locale.getLang();
  document.getElementById('nav-title').textContent = titleFor(route, t);
  document.getElementById('nav-back').hidden = isRoot(route);
  var tabBar = document.getElementById('tab-bar');
  var actionBar = document.getElementById('action-bar');
  var actions = state.detailView && state.detailView.actions;
  var showActions = !!(actions && actions.length >= 2 && !state.chat);
  tabBar.hidden = showActions;
  if (actionBar) actionBar.hidden = !showActions;
  if (showActions) {
    var buttons = [document.getElementById('action-btn-1'), document.getElementById('action-btn-2')];
    for (var b = 0; b < buttons.length; b++) {
      var spec = actions[b];
      buttons[b].textContent = spec.label;
      buttons[b].setAttribute('data-action', spec.id);
      if (spec.id === 'fav' && state.detailView.favoriteKey) buttons[b].setAttribute('data-key', state.detailView.favoriteKey);
      else buttons[b].removeAttribute('data-key');
      buttons[b].style.background = 'var(--primary)';
      buttons[b].style.color = '#fff';
    }
  }
  var active = activeTab(route);
  var labelsById = { home: t.tab_home, news: t.tab_news, community: t.tab_community, mine: t.tab_mine };
  var tabs = tabBar.querySelectorAll('.tab-item');
  for (var i = 0; i < tabs.length; i++) {
    var id = tabs[i].getAttribute('data-tab');
    tabs[i].className = 'tab-item' + (id === active ? ' active' : '');
    var label = tabs[i].querySelector('[data-label]');
    if (label) label.textContent = labelsById[id];
    var icon = tabs[i].querySelector('[data-icon]');
    if (icon) icon.src = 'assets/tab/' + id + (id === active ? '-active' : '') + '.png';
  }
}

function armTimer() {
  clearTimeout(state.timer);
  var wait = session.msUntilSettle();
  if (wait < 0) return;
  state.timer = setTimeout(function () {
    session.settleVerification();
    render();
  }, wait);
}

function loadDetail(route, t) {
  var kind = detailKind(route);
  if (!kind) return null;
  var model = MODELS[kind];
  var entity = model.getById(route.id);
  if (!entity) return null;
  return model.toDetail(entity, t, favoriteStore.has(model.favoriteKeyOf(entity.id)));
}

function renderOverlays(t) {
  var phone = document.getElementById('phone');
  var old = phone.querySelectorAll('.sheet-overlay, .bottom-sheet, .dialog-overlay, .login-mask');
  for (var i = 0; i < old.length; i++) old[i].parentNode.removeChild(old[i]);
  if (state.contact) {
    var dialog = document.createElement('div');
    dialog.className = 'dialog-overlay';
    dialog.innerHTML = '<div class="dialog-box"><p>' + esc(t.contact_title) + '</p>'
      + '<div class="checkbox-row"><label><input type="checkbox" id="allow-agent" checked> ' + esc(t.contact_agent_check) + '</label></div>'
      + '<div class="dialog-actions">'
      + '<button type="button" class="btn btn-primary" data-action="confirm-contact">' + esc(t.contact_agent) + '</button>'
      + '<button type="button" class="btn btn-primary" data-action="show-email">' + esc(t.contact_mail) + '</button>'
      + '</div></div>';
    phone.appendChild(dialog);
  }
  if (state.sheet && state.detailView) {
    var over = document.createElement('div');
    over.className = 'sheet-overlay';
    over.setAttribute('data-action', 'close-sheet');
    phone.appendChild(over);
    var sheet = document.createElement('div');
    sheet.className = 'bottom-sheet';
    var contact = state.detailView.contact || t.guide_contact_fallback;
    var body = state.sheet === 'guide'
      ? '<h3 class="sheet-title">' + esc(t.guide_title) + '</h3><div class="sheet-copy">' + richText(t.guide_body) + '</div><p class="sheet-copy"><strong>' + esc(t.guide_contact) + '</strong><br>' + esc(contact) + '</p>'
      : '<h3 class="sheet-title">' + esc(t.delegate_title) + '</h3><div class="sheet-copy">' + esc(t.delegate_body) + '</div><p class="sheet-note">' + esc(t.delegate_note) + '</p>';
    sheet.innerHTML = '<div class="sheet-handle"></div>' + body
      + '<button type="button" class="btn btn-primary btn-block" data-action="close-sheet">' + esc(t.sheet_close) + '</button>';
    phone.appendChild(sheet);
  }
  var route = parseRoute();
  if (state.loginSheet && route.name === 'mine' && !session.getState().isLoggedIn) {
    var mask = document.createElement('div');
    mask.className = 'login-mask';
    mask.innerHTML = '<div class="login-sheet">'
      + '<button type="button" class="login-close" data-action="close-login-sheet">×</button>'
      + '<div class="login-phone">' + esc(t.login_phone) + '</div>'
      + '<div class="login-agree"><button type="button" class="login-check' + (state.loginAgreed ? ' on' : '') + '" data-action="toggle-login-agree" aria-pressed="' + (state.loginAgreed ? 'true' : 'false') + '"></button>'
      + '<div class="login-agree-text">' + esc(t.login_agree_lead) + '<span class="login-link">' + esc(t.login_doc_user) + '</span>、<span class="login-link">' + esc(t.login_doc_privacy) + '</span>' + esc(t.login_agree_and) + '<span class="login-link">' + esc(t.login_doc_boss) + '</span></div></div>'
      + '<div class="login-actions"><button type="button" class="login-switch" data-action="switch-login-account">' + esc(t.login_switch) + '</button>'
      + '<button type="button" class="login-confirm" data-action="one-tap-login">' + esc(t.login_one_tap) + '</button></div></div>';
    phone.appendChild(mask);
  }
}

function openChat(type, value, t) {
  var line = type === 'email' ? t.chat_email : t.chat_phone;
  state.chat = [
    { role: 'agent', text: t.chat_hello },
    { role: 'agent', text: line + ' ' + value },
    { role: 'user', text: t.chat_user },
    { role: 'agent', text: t.chat_follow }
  ];
}

function render() {
  session.settleVerification();
  var route = parseRoute();
  var t = locale.pack();
  if (needsLogin(route)) {
    toast(t.need_login);
    go('#/mine');
    return;
  }
  var key = route.name + ':' + route.id;
  var content = document.getElementById('content');
  var scroll = key === state.routeKey ? content.scrollTop : 0;
  if (key !== state.routeKey) {
    if (state.routeKey === 'profile:' && key !== 'profile:') state.profileForm = null;
    if (state.routeKey === 'verify:' && key !== 'verify:') state.verifyForm = null;
    if (state.routeKey === 'enterprise:' && key !== 'enterprise:') state.enterpriseForm = null;
    state.sheet = '';
    state.contact = null;
    state.chat = null;
    state.loginSheet = false;
    state.routeKey = key;
  }
  state.detailView = state.chat ? null : loadDetail(route, t);
  renderChrome(route, t);
  content.innerHTML = pageHtml(route, t);
  content.scrollTop = scroll;
  renderOverlays(t);
  armTimer();
}

function openKind(kind, id) {
  if (kind === 'promo') {
    go('#/fbti');
    return;
  }
  if (kind === 'project') {
    go('#/project/' + id);
    return;
  }
  if (!MODELS[kind]) return;
  go('#/' + kind + '/' + id);
}

function onClick(event) {
  var el = event.target.closest('[data-action]');
  if (!el || !document.getElementById('phone').contains(el)) return;
  var action = el.getAttribute('data-action');
  var t = locale.pack();
  if (action === 'back') {
    if (state.chat) {
      state.chat = null;
      render();
      return;
    }
    if (state.sheet) {
      state.sheet = '';
      render();
      return;
    }
    history.back();
    return;
  }
  if (action === 'tab') {
    state.sheet = '';
    state.contact = null;
    state.chat = null;
    go('#/' + el.getAttribute('data-tab'));
    return;
  }
  if (action === 'go') {
    go(el.getAttribute('data-hash'));
    return;
  }
  if (action === 'home-filter') {
    state.homeFilter = el.getAttribute('data-filter');
    render();
    return;
  }
  if (action === 'subtab') {
    var subScope = el.getAttribute('data-scope');
    if (subScope === 'info') state.infoTab = el.getAttribute('data-tab');
    else state.communityTab = el.getAttribute('data-tab');
    render();
    return;
  }
  if (action === 'toggle-cities') {
    var scope = el.getAttribute('data-scope');
    state.expanded[scope] = !state.expanded[scope];
    render();
    return;
  }
  if (action === 'city') {
    var which = el.getAttribute('data-scope');
    var picked = el.getAttribute('data-city');
    state.expanded[which] = false;
    if (which === 'news') state.newsCity = picked;
    if (which === 'community') state.communityCity = picked;
    if (which === 'jobs') state.jobsCity = picked;
    if (which === 'profile' && state.profileForm) state.profileForm.city = picked;
    render();
    return;
  }
  if (action === 'fav') {
    favoriteStore.toggle(el.getAttribute('data-key'));
    render();
    return;
  }
  if (action === 'open') {
    openKind(el.getAttribute('data-kind'), el.getAttribute('data-id'));
    return;
  }
  if (action === 'signup') {
    toast(t.signup_ok);
    return;
  }
  if (action === 'share') {
    toast(t.share_copied);
    return;
  }
  if (action === 'map') {
    window.alert(t.map_soon);
    return;
  }
  if (action === 'guide') {
    state.sheet = 'guide';
    render();
    return;
  }
  if (action === 'delegate') {
    state.sheet = 'apply';
    render();
    return;
  }
  if (action === 'close-sheet') {
    state.sheet = '';
    render();
    return;
  }
  if (action === 'apply') {
    var current = state.detailView || {};
    var value = current.email || current.phone || 'hr@example.com';
    state.contact = { type: current.email ? 'email' : 'phone', value: value };
    render();
    return;
  }
  if (action === 'phone') {
    state.contact = { type: 'phone', value: el.getAttribute('data-phone') || '' };
    render();
    return;
  }
  if (action === 'confirm-contact') {
    var allow = document.getElementById('allow-agent');
    var pending = state.contact;
    var checked = !allow || allow.checked;
    state.contact = null;
    if (checked && pending) openChat(pending.type, pending.value, t);
    else toast(t.contact_cancel);
    render();
    return;
  }
  if (action === 'show-email') {
    var mail = state.contact ? state.contact.value : '';
    state.contact = null;
    toast(t.employer_mail + mail);
    render();
    return;
  }
  if (action === 'send-chat') {
    var input = document.getElementById('chat-input');
    var text = input && input.value.trim();
    if (!text || !state.chat) return;
    state.chat.push({ role: 'user', text: text });
    state.chat.push({ role: 'agent', text: t.chat_reply });
    render();
    return;
  }
  if (action === 'login') {
    state.loginSheet = true;
    state.loginAgreed = false;
    render();
    return;
  }
  if (action === 'close-login-sheet' || action === 'switch-login-account') {
    state.loginSheet = false;
    state.loginAgreed = false;
    render();
    return;
  }
  if (action === 'toggle-login-agree') {
    state.loginAgreed = !state.loginAgreed;
    render();
    return;
  }
  if (action === 'one-tap-login') {
    if (!state.loginAgreed) {
      toast(t.login_need_agree);
      return;
    }
    state.loginSheet = false;
    session.login();
    toast(t.login_ok);
    render();
    return;
  }
  if (action === 'logout') {
    session.logout();
    state.profileForm = null;
    state.verifyForm = null;
    state.enterpriseForm = null;
    toast(t.logout_ok);
    render();
    return;
  }
  if (action === 'interest' && state.profileForm) {
    var option = profileModel.INTEREST_OPTIONS[Number(el.getAttribute('data-index'))];
    var interests = state.profileForm.interests;
    var index = interests.indexOf(option);
    if (index >= 0) interests.splice(index, 1);
    else interests.push(option);
    render();
    return;
  }
  if (action === 'save-profile' && state.profileForm) {
    var nickname = (state.profileForm.nickname || '').trim();
    if (!nickname) {
      toast(t.need_nickname);
      return;
    }
    session.updateProfile({
      nickname: nickname,
      city: state.profileForm.city,
      interests: state.profileForm.interests
    });
    state.profileForm = null;
    toast(t.save_ok);
    go('#/mine');
    return;
  }
  if (action === 'doc-type' && state.verifyForm && !state.verifyForm.locked) {
    state.verifyForm.idType = el.getAttribute('data-id-type');
    render();
    return;
  }
  if (action === 'pick-photo') {
    if (state.verifyForm && state.verifyForm.locked) return;
    document.getElementById('id-file').click();
    return;
  }
  if (action === 'submit-verify' && state.verifyForm && !state.verifyForm.locked) {
    var realName = (state.verifyForm.realName || '').trim();
    var idNumber = (state.verifyForm.idNumber || '').trim();
    if (!realName) {
      toast(t.need_name);
      return;
    }
    if (idNumber.length < 6) {
      toast(t.need_id);
      return;
    }
    if (!state.verifyForm.idUploaded) {
      toast(t.need_photo);
      return;
    }
    session.submitVerification({
      realName: realName,
      idNumber: idNumber,
      idType: state.verifyForm.idType,
      idPhoto: state.verifyForm.idPhoto
    });
    render();
    return;
  }
  if (action === 'submit-enterprise' && state.enterpriseForm) {
    var phone = (state.enterpriseForm.phone || '').trim();
    var email = (state.enterpriseForm.email || '').trim();
    if (!phone) {
      toast(t.need_phone);
      return;
    }
    if (email.indexOf('@') < 1) {
      toast(t.need_email);
      return;
    }
    session.submitEnterprise({
      docType: state.enterpriseForm.docType,
      phone: phone,
      email: email
    });
    state.enterpriseForm = null;
    render();
    return;
  }
  if (action === 'enterprise-pass' || action === 'enterprise-fail') {
    session.reviewEnterprise(action === 'enterprise-pass' ? 'verified' : 'failed');
    state.enterpriseForm = null;
    render();
    return;
  }
  if (action === 'lang') {
    locale.setLang(el.getAttribute('data-lang'));
    render();
  }
}

function onInput(event) {
  var field = event.target.getAttribute('data-field');
  if (!field) return;
  var route = parseRoute();
  if (route.name === 'profile' && state.profileForm) state.profileForm[field] = event.target.value;
  if (route.name === 'verify' && state.verifyForm) state.verifyForm[field] = event.target.value;
  if (route.name === 'enterprise' && state.enterpriseForm) state.enterpriseForm[field] = event.target.value;
}

function readPhoto(file) {
  if (!file || !state.verifyForm) return;
  var reader = new FileReader();
  reader.onload = function () {
    var image = new Image();
    image.onload = function () {
      var canvas = document.createElement('canvas');
      var scale = Math.min(1, 800 / image.width);
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      state.verifyForm.idPhoto = canvas.toDataURL('image/jpeg', 0.72);
      state.verifyForm.idUploaded = true;
      render();
    };
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function start() {
  session.init();
  if (!location.hash || location.hash === '#' || location.hash === '#/') {
    history.replaceState(null, '', '#/community');
  }
  document.getElementById('phone').addEventListener('click', onClick);
  document.getElementById('content').addEventListener('input', onInput);
  document.getElementById('content').addEventListener('change', onInput);
  document.getElementById('id-file').addEventListener('change', function (event) {
    var file = event.target.files && event.target.files[0];
    event.target.value = '';
    readPhoto(file);
  });
  window.addEventListener('hashchange', render);
  render();
}

start();
