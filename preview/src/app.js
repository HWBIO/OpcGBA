/* Browser shell. Lists, details, favorites, and copy come from the mini program modules. */
var news = require('../../models/news');
var activity = require('../../models/activity');
var community = require('../../models/community');
var job = require('../../models/job');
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
  communityTab: 'community',
  communityCity: '全部',
  jobsCity: '全部',
  expanded: {},
  profileForm: null,
  verifyForm: null,
  timer: null,
  toastTimer: null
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
  var name = parts[0] || 'home';
  var known = {
    home: 1, news: 1, community: 1, mine: 1, activity: 1, job: 1,
    profile: 1, verify: 1, favorites: 1, fbti: 1, join: 1, language: 1
  };
  if (!known[name]) name = 'home';
  return { name: name, id: parts[1] || '' };
}

function isRoot(route) {
  if (route.name === 'home' || route.name === 'mine') return true;
  if ((route.name === 'news' || route.name === 'community') && !route.id) return true;
  return false;
}

function titleFor(route, t) {
  if (route.name === 'home') return t.tab_home;
  if (route.name === 'news') return route.id ? t.nav_detail : t.tab_news;
  if (route.name === 'community') return route.id ? t.nav_detail : t.tab_community;
  if (route.name === 'activity' || route.name === 'job') return t.nav_detail;
  if (route.name === 'mine') return t.tab_mine;
  if (route.name === 'profile') return t.nav_edit;
  if (route.name === 'verify') return t.nav_verify;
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
      + '<div class="mini-tags">' + chips + '</div></div>'
      + heart + '</div>';
  }
  if (view.layout === 'cover') {
    return '<div class="card" data-action="open" data-kind="' + esc(view.kind) + '" data-id="' + esc(view.id) + '">'
      + '<img class="card-img" src="' + esc(asset(view.cover)) + '" alt="">'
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

function detailHtml(view, t) {
  var metas = '';
  var rows = view.metas || [];
  for (var i = 0; i < rows.length; i++) {
    var row = rows[i];
    var extra = '';
    if (row.cert === 'verified') extra += '<span class="cert-tag cert-verified">✓ ' + esc(t.cert_verified) + '</span>';
    if (row.cert === 'deposit') extra += '<span class="cert-tag cert-deposit">' + esc(t.cert_deposit) + '</span>';
    if (row.jobBadge === 'part') extra += '<span class="job-type part">' + esc(t.part) + '</span>';
    if (row.jobBadge === 'full') extra += '<span class="job-type full">' + esc(t.full) + '</span>';
    metas += '<div class="detail-meta">' + esc(row.label) + esc(row.value) + extra + '</div>';
  }
  var signup = view.showSignup
    ? '<button type="button" class="btn btn-primary" data-action="signup">' + esc(t.signup) + '</button>'
    : '';
  return '<div class="detail-page"><img class="detail-img" src="' + esc(asset(view.cover)) + '" alt="">'
    + '<div class="detail-body"><div class="title-wrap"><span class="fav-btn' + (view.favored ? ' active' : '') + '" data-action="fav" data-key="' + esc(view.favoriteKey) + '">♥</span>'
    + '<div class="detail-title">' + esc(view.title) + '</div></div>'
    + metas
    + tagsHtml(view.tags, true)
    + '<div class="detail-content">' + esc(view.content) + '</div>'
    + '<button type="button" class="share-btn" data-action="share" data-title="' + esc(view.title) + '">' + esc(t.share) + '</button>'
    + signup
    + '</div></div>';
}

function homePage(t) {
  var filters = [
    { key: 'all', label: t.filter_all },
    { key: 'news', label: t.filter_news },
    { key: 'activity', label: t.filter_activity },
    { key: 'other', label: t.filter_other }
  ];
  var cards = feed.homeCards(state.homeFilter, t);
  var html = '<div class="page" data-page="home"><div class="banner">'
    + '<img class="banner-photo" src="' + esc(asset(covers.banner)) + '" alt="">'
    + '<div class="banner-shade"></div>'
    + '<div class="banner-text"><div class="banner-title">'
    + esc(t.banner_title) + '</div><div class="banner-sub">' + esc(t.banner_sub) + '</div></div></div>';
  html += '<div class="filter-row">';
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
  var records = news.listByCity(state.newsCity).slice(0, 8);
  var html = '<div class="page" data-page="news">' + cityFilter('news', state.newsCity, t);
  if (!records.length) html += emptyHtml(t);
  for (var i = 0; i < records.length; i++) {
    html += cardHtml(news.toListCard(records[i], t, favoriteStore.has(news.favoriteKeyOf(records[i].id))));
  }
  html += '</div>';
  return html;
}

function communityPage(t) {
  var html = '<div class="page" data-page="community"><div class="sub-tabs">'
    + '<button type="button" class="sub-tab' + (state.communityTab === 'community' ? ' active' : '') + '" data-action="subtab" data-tab="community">' + esc(t.tab_community) + '</button>'
    + '<button type="button" class="sub-tab' + (state.communityTab === 'jobs' ? ' active' : '') + '" data-action="subtab" data-tab="jobs">' + esc(t.jobs) + '</button>'
    + '</div>';
  if (state.communityTab === 'jobs') {
    var jobs = job.listByCity(state.jobsCity).slice(0, 8);
    html += cityFilter('jobs', state.jobsCity, t);
    if (!jobs.length) html += emptyHtml(t);
    for (var j = 0; j < jobs.length; j++) {
      html += cardHtml(job.toListCard(jobs[j], t, favoriteStore.has(job.favoriteKeyOf(jobs[j].id))));
    }
  } else {
    var groups = community.listByCity(state.communityCity).slice(0, 8);
    html += cityFilter('community', state.communityCity, t);
    if (!groups.length) html += emptyHtml(t);
    for (var i = 0; i < groups.length; i++) {
      html += cardHtml(community.toListCard(groups[i], t, favoriteStore.has(community.favoriteKeyOf(groups[i].id))));
    }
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
      + '<button type="button" class="menu-item" data-action="go" data-hash="#/verify"><span class="menu-icon">🪪</span><span class="menu-text">' + esc(t.verify) + '</span>' + badge(status, t) + '<span class="arrow">›</span></button>'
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
      idType: verification.idType || 'idcard',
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

function verifyPage(t) {
  var form = ensureVerifyForm();
  var types = [
    { key: 'idcard', label: t.doc_idcard },
    { key: 'hkmo', label: t.doc_hkmo },
    { key: 'passport', label: t.doc_passport }
  ];
  var chips = '';
  for (var i = 0; i < types.length; i++) {
    chips += '<button type="button" class="interest-tag' + (form.idType === types[i].key ? ' selected' : '') + (form.locked ? ' locked' : '') + '" data-action="doc-type" data-id-type="' + types[i].key + '">' + esc(types[i].label) + '</button>';
  }
  var statusText = form.status === 'verified' ? t.verified : (form.status === 'pending' ? t.pending : t.unverified);
  var photo = form.idPhoto
    ? '<img class="id-preview" src="' + esc(form.idPhoto) + '" alt="">'
    : esc(form.idUploaded ? t.uploaded_id : t.upload_id);
  var submit = form.locked ? '' : '<button type="button" class="btn btn-primary btn-block" data-action="submit-verify">' + esc(t.submit_verify) + '</button>';
  return '<div class="page" data-page="verify"><div class="status-line">' + esc(statusText) + '</div>'
    + '<div class="form-group"><label class="form-label">' + esc(t.real_name) + '</label><input class="form-input" data-field="realName" value="' + esc(form.realName) + '"' + (form.locked ? ' disabled' : '') + '></div>'
    + '<div class="form-group"><label class="form-label">' + esc(t.id_type) + '</label><div class="interest-tags">' + chips + '</div></div>'
    + '<div class="form-group"><label class="form-label">' + esc(t.id_number) + '</label><input class="form-input" data-field="idNumber" value="' + esc(form.idNumber) + '" placeholder="' + esc(t.id_number) + '"' + (form.locked ? ' disabled' : '') + '></div>'
    + '<div class="form-group"><label class="form-label">' + esc(t.phone) + '</label><input class="form-input" value="' + esc(form.phone) + '" disabled></div>'
    + '<div class="form-group"><label class="form-label">' + esc(t.id_photo) + '</label><div class="id-upload' + (form.idUploaded ? ' uploaded' : '') + '" data-action="pick-photo">' + photo + '</div></div>'
    + submit + '</div>';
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

function pageHtml(route, t) {
  if (route.name === 'home') return homePage(t);
  if (route.name === 'news' && !route.id) return newsPage(t);
  if (route.name === 'news') return detailPage('news', route.id, t);
  if (route.name === 'community' && !route.id) return communityPage(t);
  if (route.name === 'community') return detailPage('community', route.id, t);
  if (route.name === 'activity') return detailPage('activity', route.id, t);
  if (route.name === 'job') return detailPage('job', route.id, t);
  if (route.name === 'mine') return minePage(t);
  if (route.name === 'profile') return profilePage(t);
  if (route.name === 'verify') return verifyPage(t);
  if (route.name === 'favorites' && !route.id) return favoritesPage(t);
  if (route.name === 'favorites') return favListPage(route.id, t);
  if (route.name === 'fbti') return fbtiPage(t);
  if (route.name === 'join') return joinPage(t);
  if (route.name === 'language') return languagePage(t);
  return homePage(t);
}

function needsLogin(route) {
  if (!session.getState().isLoggedIn && (route.name === 'profile' || route.name === 'verify' || route.name === 'favorites')) {
    return true;
  }
  return false;
}

function activeTab(route) {
  if (route.name === 'news') return 'news';
  if (route.name === 'community' || route.name === 'job') return 'community';
  if (route.name === 'mine' || route.name === 'profile' || route.name === 'verify' || route.name === 'favorites' || route.name === 'fbti' || route.name === 'join' || route.name === 'language') return 'mine';
  return 'home';
}

function renderChrome(route, t) {
  document.documentElement.lang = locale.getLang();
  document.getElementById('nav-title').textContent = titleFor(route, t);
  document.getElementById('nav-back').hidden = isRoot(route);
  var tabBar = document.getElementById('tab-bar');
  tabBar.hidden = !isRoot(route);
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
    state.routeKey = key;
  }
  renderChrome(route, t);
  content.innerHTML = pageHtml(route, t);
  content.scrollTop = scroll;
  armTimer();
}

function openKind(kind, id) {
  if (kind === 'promo') {
    go('#/fbti');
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
    history.back();
    return;
  }
  if (action === 'tab') {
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
    state.communityTab = el.getAttribute('data-tab');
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
    toast(el.getAttribute('data-title') || t.share);
    return;
  }
  if (action === 'login') {
    session.login();
    toast(t.login_ok);
    render();
    return;
  }
  if (action === 'logout') {
    session.logout();
    state.profileForm = null;
    state.verifyForm = null;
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
  if (!location.hash) history.replaceState(null, '', '#/home');
  document.getElementById('phone').addEventListener('click', onClick);
  document.getElementById('content').addEventListener('input', onInput);
  document.getElementById('id-file').addEventListener('change', function (event) {
    var file = event.target.files && event.target.files[0];
    event.target.value = '';
    readPhoto(file);
  });
  window.addEventListener('hashchange', render);
  render();
}

start();
