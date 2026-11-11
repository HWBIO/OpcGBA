const cityModel = require('../../models/city');
const localeStore = require('../../services/locale-store');

Component({
  properties: {
    value: { type: String, value: '全部' }
  },
  data: {
    expanded: false,
    mainCities: [],
    allCities: [],
    moreText: '更多',
    collapseText: '收起',
    moreActive: false
  },
  lifetimes: {
    attached: function () {
      this.syncCities();
    }
  },
  pageLifetimes: {
    show: function () {
      this.syncCities();
    }
  },
  observers: {
    value: function () {
      this.syncCities();
    }
  },
  methods: {
    decorate: function (keys, t) {
      const out = [];
      for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        out.push({ key: key, label: t['city_' + key] || key });
      }
      return out;
    },
    syncCities: function () {
      const t = localeStore.pack();
      const value = this.data.value || '全部';
      this.setData({
        mainCities: this.decorate(cityModel.MAIN, t),
        allCities: this.decorate(cityModel.ALL, t),
        moreText: t.more,
        collapseText: t.collapse,
        moreActive: cityModel.MAIN.indexOf(value) < 0
      });
    },
    onToggle: function () {
      this.setData({ expanded: !this.data.expanded });
    },
    onPick: function (e) {
      const city = e.currentTarget.dataset.city;
      this.setData({ expanded: false });
      this.triggerEvent('change', { city: city });
    }
  }
});
