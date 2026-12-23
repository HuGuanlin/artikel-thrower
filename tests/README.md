# Artikel thrower 测试

在仓库根目录执行命令。Node.js 需为 22.15 或更高版本。单元测试直接读取 `src/` 和 `data/`，不需要构建、浏览器或外部词典。

```sh
node --test tests/*.test.mjs
```

如果终端不展开通配符，使用 `npm test`。学习和存档测试覆盖 360 关、补投、跟练、间隔复习、刷新续答、昵称、累计积分和浏览器禁用存档。触感测试用模拟设备检查轻振、双振及停止行为。词库测试检查 2,520 个不同名词、各级词数、来源字段、双语例句和已核对的属格形式。

## 本机网页测试

浏览器测试使用项目依赖中的 Playwright。首次准备环境可以运行以下命令，安装依赖和浏览器时通常需要联网。也可以通过 `CHROME_PATH` 指向本机已安装的 Chromium 或 Chrome 可执行文件，跳过浏览器下载。

```sh
npm ci
npx playwright install chromium
```

若要测刚改过的源码，先运行 `npm run build` 更新网页和离线版。已有完整的 `docs/` 时可以直接测静态网页。

```sh
node tests/pages.cjs
node tests/pages.cjs --full
node tests/pages.cjs flows book
```

选择其中一条即可。默认运行快速检查，验证手机昵称、可用时的 3D 换装、投对和投错、重载继续、词库搜索，以及桌面禁用 WebGL 后的图标模式。`--full` 运行下表全部项目。也能按名称选择其中几项。

脚本在 `127.0.0.1` 上使用临时端口，将 `docs/` 挂载到 `/artikel-thrower/`，结束时关闭服务。页面操作在临时浏览器上下文中完成。测试拦截外站请求、API、写请求与 WebSocket，检查资源加载和本地单人界面。所有测试均可在依赖就绪后离线运行。

| 项目 | 检查内容 |
| --- | --- |
| `smoke` | 快速检查及独立会话 |
| `flows` | 3D 配色、触摸、拖放、补投、错词练习、词库筛选、章节考试、次日复习中断恢复，最终累计 42 分 |
| `feedback` | 命中与回弹的关键动画帧、白色冠词、正确桶提示、声音与模拟振动 |
| `layout` | 23 种尺寸下的菜单、关卡、长词、手动反馈和对话框布局 |
| `sweep` | 逐题完成 360 关，刷新后保留 3,600 分和 2,520 个已学词 |
| `book` | 选关目录、词库打开与下载、文件一致性、2,520 条双语例句和搜索筛选 |

`flows` 和 `feedback` 需要 WebGL 2。若在无图形环境中运行，可先用 `node tests/pages.cjs smoke sweep book`。截图、声音样本和测试报告放在 `build/qa/`，设置 `SHOTS=no` 可关闭布局截图。

## 单文件和专项检查

`npm run build:offline` 生成 `build/Artikel thrower.html` 和 `build/vocabulary.html`。直接启动各页面脚本时默认打开离线单文件，也可把 `GAME_URL` 设为本地文件网址或已运行的环回静态站点地址。

```sh
node tests/smoke.cjs
node tests/flows.cjs chromium desktop
node tests/sweep.cjs 320x568
node tests/book.cjs
node tests/props.cjs
node tests/audio.cjs
```

`props.cjs` 从单文件读取内联模型，逐词检查手持物件的尺寸和切换。`audio.cjs` 用浏览器音频引擎检验音高、峰值、响度和静音。安装 Playwright WebKit 后，还可以运行 `node tests/smoke.cjs webkit`。

## 可选的词典原文核对

如需复核 CSV 行号或 PDF 页码，请根据 [来源清单](../data/sources.json) 自行准备有权使用的资料，放在仓库外的同一目录。支持 `nouns.csv`、`vhs-a1.pdf`、`goethe-a1.pdf`、`goethe-a2.pdf` 和 `goethe-b1.pdf`。检查 CSV 需要 Python 3.10+ 和 Node.js，检查 PDF 还需要 `pypdfium2`。

```sh
python tests/sources.py ../dictionary-files
```

脚本只检查目录中已有的资料，在 `build/qa/sources.json` 中分别记录核对数、跳过数和错误。没有识别到资料或匹配失败时返回非零退出码。词典版本变化可能导致行号或页码偏移。语义是否贴切及难度分级仍需人工判断。
