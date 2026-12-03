const localeBehavior = require('../../behaviors/locale');
const localeStore = require('../../services/locale-store');
const session = require('../../services/session-store');
const profileModel = require('../../models/profile');

Page({
  behaviors: [localeBehavior],
  data: {
    ready: false,
    realName: '',
    idNumber: '',
    idType: 'idcard',
    idPhoto: '',
    idUploaded: false,
    photoBroken: false,
    phone: '',
    locked: false,
    status: 'none',
    docTypes: [],
  },
  onLoad() {
    if (!session.getState().isLoggedIn) return;
    const verification = session.getState().profile.verification;
    this.setData({
      realName: verification.realName || '',
      idNumber: verification.idNumber || '',
      idType: verification.idType || 'cn_id',
      idPhoto: verification.idPhoto || '',
      idUploaded: !!verification.idUploaded,
      phone: session.getState().profile.phone,
      ready: true
    });
  },
  onShow() {
    session.settleVerification();
    const t = this.refreshLang();
    wx.setNavigationBarTitle({ title: t.nav_verify });
    if (!session.getState().isLoggedIn) {
      this.leave(t);
      return;
    }
    this.paint(t);
    this.armTimer();
  },
  onHide() {
    this.clearTimer();
  },
  onUnload() {
    this.clearTimer();
  },
  leave(t) {
    wx.showToast({ title: t.need_login, icon: 'none' });
    setTimeout(function () {
      wx.navigateBack({
        fail: function () {
          wx.switchTab({ url: '/pages/mine/mine' });
        }
      });
    }, 500);
  },
  clearTimer() {
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }
  },
  armTimer() {
    this.clearTimer();
    const wait = session.msUntilSettle();
    if (wait < 0) return;
    const that = this;
    this._timer = setTimeout(function () {
      session.settleVerification();
      that.paint(localeStore.pack());
    }, wait);
  },
  paint(t) {
    const profile = session.getState().profile;
    const status = profileModel.statusOf(profile);
    const docTypes = [
      { key: 'cn_id', label: t.doc_cn_id },
      { key: 'cn_passport', label: t.doc_cn_passport },
      { key: 'hk_id', label: t.doc_hk_id },
      { key: 'mo_id', label: t.doc_mo_id }
    ];
    const idType = profileModel.normalizeIdType(this.data.idType || profile.verification.idType);
    let docIndex = 0;
    for (let i = 0; i < docTypes.length; i++) {
      if (docTypes[i].key === idType) docIndex = i;
    }
    this.setData({
      phone: profile.phone,
      status: status,
      locked: status !== 'none',
      idType: idType,
      docTypes: docTypes,
      docIndex: docIndex
    });
  },
  onName(e) {
    if (this.data.locked) return;
    this.setData({ realName: e.detail.value });
  },
  onNumber(e) {
    if (this.data.locked) return;
    this.setData({ idNumber: e.detail.value });
  },
  onDoc(e) {
    if (this.data.locked) return;
    const index = Number(e.detail.value);
    const item = this.data.docTypes[index];
    if (!item) return;
    this.setData({ idType: item.key, docIndex: index });
  },
  onUpload() {
    if (this.data.locked) return;
    const that = this;
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: function (res) {
        const path = res.tempFilePaths && res.tempFilePaths[0];
        if (!path) return;
        that.setData({ idPhoto: path, idUploaded: true, photoBroken: false });
      }
    });
  },
  onPhotoError() {
    this.setData({ photoBroken: true });
  },
  onSubmit() {
    const t = localeStore.pack();
    if (this.data.locked) return;
    const realName = (this.data.realName || '').trim();
    const idNumber = (this.data.idNumber || '').trim();
    if (!realName) {
      wx.showToast({ title: t.need_name, icon: 'none' });
      return;
    }
    if (idNumber.length < 6) {
      wx.showToast({ title: t.need_id, icon: 'none' });
      return;
    }
    if (!this.data.idUploaded) {
      wx.showToast({ title: t.need_photo, icon: 'none' });
      return;
    }
    session.submitVerification({
      realName: realName,
      idNumber: idNumber,
      idType: this.data.idType,
      idPhoto: this.data.idPhoto
    });
    this.paint(t);
    this.armTimer();
  }
});
