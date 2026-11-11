Component({
  properties: {
    view: { type: Object, value: null }
  },
  methods: {
    onOpen: function () {
      const view = this.data.view || {};
      this.triggerEvent('open', { kind: view.kind, id: view.id });
    },
    onFav: function () {
      const view = this.data.view || {};
      this.triggerEvent('fav', { favoriteKey: view.favoriteKey });
    }
  }
});
