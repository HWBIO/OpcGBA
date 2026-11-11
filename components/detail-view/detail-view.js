Component({
  properties: {
    view: { type: Object, value: null },
    shareText: { type: String, value: '分享' },
    signupText: { type: String, value: '立即报名' },
    certVerifiedText: { type: String, value: '已认证' },
    certDepositText: { type: String, value: '已交保证金' },
    partText: { type: String, value: '兼职' },
    fullText: { type: String, value: '全职' },
    copy: { type: Object, value: {} }
  },
  methods: {
    onFav: function () {
      this.triggerEvent('fav');
    },
    onSignup: function () {
      this.triggerEvent('signup');
    },
    onMap: function () {
      const copy = this.data.copy || {};
      wx.showToast({ title: copy.map_soon || '地图功能即将上线', icon: 'none' });
    },
    onAction: function (e) {
      const id = e.currentTarget.dataset.id;
      const view = this.data.view || {};
      const copy = this.data.copy || {};
      if (id === 'fav') {
        this.onFav();
        return;
      }
      if (id === 'signup') {
        this.onSignup();
        return;
      }
      if (id === 'guide') {
        const contact = view.contact || copy.guide_contact_fallback || '张经理 138-0000-0000';
        wx.showModal({
          title: copy.guide_title || '入住指南',
          content: (copy.guide_body || '') + '\n' + (copy.guide_contact || '联系人') + '\n' + contact,
          showCancel: false
        });
        return;
      }
      if (id === 'delegate') {
        wx.showModal({
          title: copy.delegate_title || '委托申请',
          content: (copy.delegate_body || '') + '\n' + (copy.delegate_note || ''),
          showCancel: false
        });
        return;
      }
      if (id === 'apply' || id === 'phone') {
        const value = id === 'phone' ? (view.phone || '') : (view.email || view.phone || 'hr@example.com');
        wx.showModal({
          title: copy.contact_title || '是否通过 Agent 联系该雇主？',
          content: (copy.contact_agent_check || '') + '\n' + value,
          confirmText: '协助',
          cancelText: '邮件',
          success: function (res) {
            wx.showToast({
              title: res.confirm ? (copy.chat_title || 'Agent 联系') : ((copy.employer_mail || '雇主邮件地址：') + value),
              icon: 'none'
            });
          }
        });
      }
    }
  }
});
