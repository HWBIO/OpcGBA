Component({
  properties: {
    view: { type: Object, value: null },
    shareText: { type: String, value: '分享' },
    signupText: { type: String, value: '立即报名' },
    certVerifiedText: { type: String, value: '已认证' },
    certDepositText: { type: String, value: '已交保证金' },
    partText: { type: String, value: '兼职' },
    fullText: { type: String, value: '全职' }
  },
  methods: {
    onFav: function () {
      this.triggerEvent('fav');
    },
    onSignup: function () {
      this.triggerEvent('signup');
    }
  }
});
