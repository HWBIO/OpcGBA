const session = require('./services/session-store');
const localeStore = require('./services/locale-store');

App({
  onLaunch() {
    session.init();
    session.settleVerification();
  },
  onShow() {
    session.settleVerification();
    localeStore.applyTabBar();
  }
});
