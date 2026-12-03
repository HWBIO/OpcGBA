const localeBehavior = require('../../behaviors/locale');
const localeStore = require('../../services/locale-store');
const session = require('../../services/session-store');
const profileModel = require('../../models/profile');

function docTypesOf(t) {
  return [
    { key: 'cn_license', label: t.org_cn_license },
    { key: 'hk_br', label: t.org_hk_br },
    { key: 'mo_license', label: t.org_mo_license }
  ];
}

function indexOf(types, key) {
  for (let i = 0; i < types.length; i++) {
    if (types[i].key === key) return i;
  }
  return 0;
}

Page({
  behaviors: [localeBehavior],
  data: {
    ready: false,
    status: 'none',
    docType: 'cn_license',
    docIndex: 0,
    docLabel: '',
    docTypes: [],
    phone: '',
    email: ''
  },
  onShow() {
    const t = this.refreshLang();
    wx.setNavigationBarTitle({ title: t.nav_enterprise });
    if (!session.getState().isLoggedIn) {
      wx.showToast({ title: t.need_login, icon: 'none' });
      setTimeout(function () {
        wx.navigateBack({
          fail: function () {
            wx.switchTab({ url: '/pages/mine/mine' });
          }
        });
      }, 500);
      return;
    }
    this.paint(t);
  },
  paint(t) {
    const enterprise = session.getState().profile.enterprise;
    const types = docTypesOf(t);
    const docType = profileModel.normalizeOrgType(enterprise.docType);
    const docIndex = indexOf(types, docType);
    this.setData({
      ready: true,
      status: profileModel.enterpriseStatusOf(session.getState().profile),
      docType: docType,
      docIndex: docIndex,
      docLabel: types[docIndex].label,
      docTypes: types,
      phone: enterprise.phone || '',
      email: enterprise.email || ''
    });
  },
  onDoc(e) {
    const index = Number(e.detail.value);
    const item = this.data.docTypes[index];
    if (!item) return;
    this.setData({ docType: item.key, docIndex: index, docLabel: item.label });
  },
  onPhone(e) {
    this.setData({ phone: e.detail.value });
  },
  onEmail(e) {
    this.setData({ email: e.detail.value });
  },
  onSubmit() {
    const t = localeStore.pack();
    const phone = (this.data.phone || '').trim();
    const email = (this.data.email || '').trim();
    if (!phone) {
      wx.showToast({ title: t.need_phone, icon: 'none' });
      return;
    }
    if (email.indexOf('@') < 1) {
      wx.showToast({ title: t.need_email, icon: 'none' });
      return;
    }
    session.submitEnterprise({
      docType: this.data.docType,
      phone: phone,
      email: email
    });
    this.paint(t);
  },
  onPass() {
    session.reviewEnterprise('verified');
    this.paint(localeStore.pack());
  },
  onFail() {
    session.reviewEnterprise('failed');
    this.paint(localeStore.pack());
  }
});
