# 旅迹 Journey Atlas

记录走过的路、住过的酒店、坐过的航班和想去的地方的网页 App。**不用安装，打开网页就能用**；数据默认只存在你自己的浏览器里。

在线地址（开启 GitHub Pages 之后）：**https://zoehu92.github.io/Journey-Atlas/**

> 由 Claude 网页版里的 artifact 迁移而来。迁移后不再受 artifact 的地区限制和沙箱限制，并新增了城市级地图、外部 AI、多设备同步和旅友墙。

## 功能

| | 说明 |
|---|---|
| 地图 | 真实底图可选：Esri 浅色图（海外默认）、Esri 街道图、高德（中国大陆默认）、OpenStreetMap、Esri 卫星图，都不需要 API Key；还有不联网也能用的简洁矢量图。可以放大到街道级别。某个底图加载失败时会自动临时换成能用的 |
| 精确到城市 | 世界各国的省 / 州 / 都道府县（Natural Earth），中国到地级市（阿里云 DataV）。去过的省份和城市会在地图上着色；放大后点击地图可以直接标记「去过这个城市」 |
| 地点搜索 | OpenStreetMap Nominatim 搜索任意地点，自动填好城市、省份、国家和坐标；查不到时可以用 AI 补全 |
| 外部 AI | 用你自己的 API Key 接入 Claude、DeepSeek、通义千问、Kimi、智谱 GLM、豆包、硅基流动、OpenAI、Gemini、OpenRouter，或本地 Ollama。用来识别预订邮件 / PDF / 截图、批量查坐标、整理会员福利、推荐目的地 |
| 多设备同步 | 用 GitHub Gist 当云端（私密 Gist），可选同步密码做端到端加密（AES-GCM）。手机和电脑各自修改后会按记录合并，删除也会同步 |
| 旅友墙 | 把足迹摘要做成分享链接发给朋友；对方打开后可以把你加到 TA 的地图上，对比彼此去过的地方 |
| 离线 / 主屏幕 | 支持「添加到主屏幕」，打开过一次后断网也能看 |
| 中英双语 | 默认中文；第一次打开时先选语言（中文 / English），之后点页面上方的「English / 中文」或在设置里随时切换 |

另外保留了原来的全部功能：足迹、酒店、航班、会员等级与福利、愿望清单、日记、灵感、导入导出备份。

## 部署到 GitHub Pages（一次性）

1. 打开仓库 **Settings → Pages**。
2. **Source** 选 **GitHub Actions**。
3. 每次推送到默认分支，`.github/workflows/pages.yml` 会自动发布。第一次也可以到 **Actions → Deploy to GitHub Pages → Run workflow** 手动运行。
4. 几分钟后访问 `https://zoehu92.github.io/Journey-Atlas/`。

> GitHub 免费账户的 Pages 需要仓库是公开的（私有仓库需要 Pro）。仓库里没有任何密钥，公开是安全的：API Key、同步令牌都只保存在各自的浏览器里。

本地预览：

```bash
python3 -m http.server 8000
```

然后打开 http://localhost:8000 。（直接双击 `index.html` 也能用大部分功能，但浏览器会拦截部分本地文件读取，建议用上面的方式。）

## 接入 AI

打开 App → **设置 → AI 助手**：选服务商、粘贴 API Key、点「测试连接」。Key 只存在这台设备的浏览器里，不会写进备份文件，也不会同步到云端。

| 服务商 | 在哪里拿 Key | 备注 |
|---|---|---|
| DeepSeek | platform.deepseek.com | 便宜，中文好；不能看图片 |
| 通义千问 | 阿里云百炼控制台 | 文字用 qwen-plus，图片自动用 qwen-vl-plus |
| Kimi / 智谱 GLM / 硅基流动 | 各自控制台 | 都支持图片 |
| 豆包 | 火山方舟控制台 | 需要填模型 ID 或推理接入点 ID（`ep-…`） |
| Claude | console.anthropic.com | 识别截图和 PDF 效果最好；只在 Anthropic 支持的国家和地区可用 |
| OpenAI / Gemini / OpenRouter | 各自控制台 | 海外网络 |
| 本地 Ollama | 无需 Key | 需要设置 `OLLAMA_ORIGINS=*` 允许网页访问 |

没有 Key 也能用：识别时选「用其他 AI」，App 会生成一段提示词，复制到任何聊天 AI（豆包、Kimi、ChatGPT……），再把回答粘贴回来即可。

### 如果提示「连不上 AI 服务」

有些服务商不允许网页直接调用（浏览器会因为 CORS 拦截），或在你的网络里访问不了。可以部署仓库里的 `worker/ai-proxy.js` 作为中转：

1. 注册 Cloudflare → **Workers & Pages → 创建 Worker**，把 `worker/ai-proxy.js` 的内容粘贴进去，部署。
2. （可选）在 Worker 的变量里加 `ALLOWED_ORIGINS = https://zoehu92.github.io`，只允许你的页面使用。
3. 在 App 的 AI 设置里，把 Worker 地址填到「CORS 代理」。

代理只转发到白名单里的 AI 服务商，不保存任何内容。

## 多设备同步

1. 在 GitHub 打开 **Settings → Developer settings → Personal access tokens → Fine-grained tokens**，新建一个令牌，权限只勾 **Account permissions → Gists: Read and write**（也可以用经典令牌，只勾 `gist`）。
2. App → **设置 → 云同步**，粘贴令牌，设一个同步密码（推荐），点「连接并同步」。
3. 另一台设备上用**同一个令牌和同一个密码**连接，会自动找到同一份数据并合并。

之后每次修改都会在几秒后自动同步，打开 App 时也会先拉取一次。数据存在你 GitHub 账号下的一个私密 Gist 里；设了同步密码的话，Gist 里只有密文，忘记密码就无法解密（本地数据不受影响）。

## 旅友墙

- **分享链接**：旅友页 →「复制分享链接」。链接里直接带着你的足迹摘要：去过的国家和省份、地点名和大致坐标（保留两位小数），以及房晚数、航班数、飞行里程等总数。不包含酒店和航班明细、会员信息、日记和备注。
- **公开摘要**：连接云同步后，可以把摘要发布成一个单独的 Gist，链接会一直保持最新；随时可以撤回。
- 朋友打开链接后确认添加，你就会出现在 TA 的地图上（只存在 TA 的浏览器里）。

## 隐私

- 没有服务器、没有账号、没有统计代码。所有记录默认只存在你的浏览器（localStorage）里。
- 地点搜索会把搜索词发给 OpenStreetMap Nominatim；地图图块从所选底图服务商加载；中国城市边界从阿里云 DataV 加载。
- 使用 AI 时，要识别的内容会直接从你的浏览器发给你选择的 AI 服务商（或你自己的代理）。
- 记得定期在「设置 → 备份」导出 JSON，或者开启云同步。

## 在中国大陆使用的注意事项

- `github.io` 在部分网络下可能访问较慢或不稳定。打开过一次之后，页面会被缓存，可以离线打开。如有需要，也可以把这些静态文件原样放到国内的对象存储 / 静态托管（任何能托管静态网页的地方都可以）。
- 底图建议选「高德」。高德使用 GCJ-02 坐标，App 会自动换算，记录本身始终以 WGS-84 保存，换底图不会错位。
- OpenStreetMap 搜索偶尔较慢；查不到时会自动用你配置的 AI 补全。
- Claude 只在 Anthropic 支持的国家和地区可用；在其他地区请选择 DeepSeek、通义千问、Kimi、智谱、豆包等。

## 目录结构

```
index.html            页面骨架
css/app.css           样式
js/data.js            机场、航司、会员计划、目的地等内置数据
js/i18n-en.js         英文翻译
js/geo.js             底图、坐标换算、地点搜索、省市边界
js/ai.js              外部 AI（Anthropic SDK + OpenAI 兼容接口）
js/sync.js            GitHub Gist 同步、加密、分享链接
js/app.js             主程序
js/main.js            启动
countries.json        世界国家边界（Natural Earth）
data/admin1/*.json    各国省 / 州边界（Natural Earth）
sw.js                 离线缓存
worker/ai-proxy.js    可选的 AI CORS 代理（Cloudflare Workers）
vendor/               第三方库（本地化，不依赖外部 CDN）
```

## 数据与第三方组件

- 国家和省级边界：[Natural Earth](https://www.naturalearthdata.com/)（公有领域）
- 中国地级市边界：[阿里云 DataV.GeoAtlas](https://datav.aliyun.com/portal/school/atlas/area_selector)
- 地点搜索：[OpenStreetMap Nominatim](https://nominatim.org/)、[Photon](https://photon.komoot.io/)（数据 © OpenStreetMap contributors，ODbL）
- 底图：Esri、高德地图、OpenStreetMap（按各自条款使用）
- 目的地照片：Wikimedia Commons，作者与许可见 App 内「设置」页底部和 `js/data.js` 中的 `PHOTO_CREDITS`
- [Leaflet](https://leafletjs.com/)（BSD-2-Clause）、[pdf.js](https://mozilla.github.io/pdf.js/)（Apache-2.0）、[topojson-client](https://github.com/topojson/topojson-client)（ISC）、[Anthropic TypeScript SDK](https://github.com/anthropics/anthropic-sdk-typescript)（Apache-2.0）。许可证文本见 `vendor/` 目录。
