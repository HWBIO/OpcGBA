# OPCGBA（原型）

项目是连接OPC的线上社区。

这是一个**本地原型**。

## 用微信开发者工具打开

1. 安装 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)。
2. 选择「导入项目」，目录选这个仓库的根目录。
3. `project.config.json` 里的 `appid` 是占位符 `touristappid`。请换成团队自己的小程序 AppID；没有 AppID 时可以用测试号或游客模式。不要把 AppSecret 写进仓库。
4. 编译后即可预览。示例内容来自本地文件，不需要配置服务器域名。

`wx.login` 只用于把登录按钮走通，返回的 code 不会上传。

## 浏览器预览

`preview/` 是一份可以单独发布的静态页面。用 Chrome、Safari 或 Edge 打开 `preview/index.html`（双击即可），也可以把它放到网站根目录。图片在 `preview/assets/`，不依赖仓库里其他目录，也不需要联网。

页面里的资讯、活动、社区和工作来自 `models/`、`data/` 和 `locale/`，不是另写的一份数据。改过这些目录或 `assets/` 后，在仓库根目录运行：

```
npm run preview:build
```

命令会重新生成 `preview/index.html`，并把用到的图片复制进 `preview/assets/`。请把生成结果一起保存。预览的登录、资料、收藏和语言写在浏览器 localStorage，键名同样是 `opc_gba_prototype_v1`。

### Cloudflare Pages

1. 新建 Pages 项目并连接这个仓库。
2. 构建命令留空（生成结果已经在仓库里），或填写 `npm run preview:build`。
3. 输出目录填 `preview`。
4. 不需要环境变量。这是纯静态文件，不要加 Workers 或 Functions。
5. 发布后用域名打开即可。手机和电脑都把页面放在居中的手机框里，不会铺满屏幕。页面带 `noindex`，不希望被搜索引擎收录。

`preview/_headers` 会由 Pages 加上基础响应头。本机也可以在仓库根目录执行 `npx wrangler pages deploy preview`（使用你自己的 Cloudflare 登录；仓库里没有账号或密钥）。

## 模块边界

- `models/`：领域对象。资讯、工作、活动、社区各自独立，包含字段、列表/详情映射、收藏键和本地读取。资讯的「资讯类型」是 News 模型上的枚举字段 `articleType`（`访谈` | `新闻` | `特稿`），不是标签，也没有子分类树。`models/feed-item.js` 只做首页信息流包装，指向某一个已有对象，不把字段合并成通用条目。`models/promo.js` 只放首页「其他」里的 FBTI 占位，不属于上面四类。
- `data/`：各类示例数据，按领域分文件。
- `services/`：跨页面的本地状态。`session-store` 管登录和资料，`favorite-store` 按类型保存收藏，`locale-store` 管界面语言，`feed-service` 组合首页信息流，`navigation` 负责打开对应详情页。
- `locale/`：界面文案，支持简体中文、English、繁體中文。示例正文仍是中文。
- `components/`：城市筛选、卡片、标签、详情骨架。组件只接收整理好的展示数据。
- `pages/`：页面。
- `assets/`：`images/` 是原单页演示照片的本地副本（首页横幅，以及资讯封面和其余条目共用的照片池）。`tab/` 是底部标签图标。预览和小程序都读这些本地文件，不请求外网图片。

新增一类内容时，增加自己的 `models` 与 `data` 文件，并在收藏、信息流和跳转里单独登记。不要往一个共用对象上补字段。

## 页面

| 路径 | 说明 |
| --- | --- |
| `pages/home/home` | 首页横幅，以及全部 / 资讯 / 活动 / 工作 / 其他 |
| `pages/news/news` | 资讯列表，可按城市筛选；卡片显示来源和资讯类型 |
| `pages/news-detail/news-detail` | 资讯详情；来源、资讯类型；底栏为收藏、分享 |
| `pages/activity-detail/activity-detail` | 活动详情，显示时间、地点、费用；底栏为收藏、报名 |
| `pages/community/community` | 社区 / 工作两个子页，各自按城市筛选 |
| `pages/community-detail/community-detail` | 社区详情：亮点、详情、位置、入驻政策；底栏为入驻指南、委托申请 |
| `pages/job-detail/job-detail` | 工作详情：分段职责说明和雇主卡片；底栏为收藏、申请 |
| `pages/mine/mine` | 微信登录、退出、语言 |
| `pages/profile-edit/profile-edit` | 昵称、城市、兴趣；手机号登录后只读 |
| `pages/verify/verify` | 姓名、证件类型、证件号、证件照片。状态只保存在本地 |
| `pages/favorites/favorites` | 收藏目录：资讯/政策、活动、社区、工作 |
| `pages/fav-list/fav-list` | 某一类收藏 |
| `pages/fbti/fbti` | FBTI 页。原演示没有照片，这里只保留说明文字 |
| `pages/join/join` | 加入页。原演示没有照片，这里是灰底说明文字 |
| `pages/language/language` | 语言切换 |

## 本地数据

缓存键名是 `opc_gba_prototype_v1`，里面分开存放语言、登录态、资料和按类型分组的收藏。清除开发者工具缓存后会回到初始示例账号（登录后可见）。

实名信息只留在本机，用于演示状态变化，不会提交到服务器。
