# Artikel thrower

[开始游戏](https://huguanlin.github.io/artikel-thrower/) · [查阅词库与来源](https://huguanlin.github.io/artikel-thrower/vocabulary.html) · [MIT 开源许可](LICENSE)

把手中的物品投进 **der、das、die** 三个回收桶，练习德语名词的单数第一格定冠词。A1 至 C2 共 360 关、2,520 个不同名词。点击垃圾桶或拖动物品，电脑也可以按数字键 1、2、3。

每次答对加一分。点「我的词库」查阅双语例句，点「每日复习」复习到期词汇。关卡、积分、昵称与装扮保存在当前浏览器。清除本站数据会删除进度。

## 本地运行

使用 Node.js 22.15 或更新的版本和 npm。推荐 Node.js 24。克隆仓库，在根目录执行以下命令。

```sh
npm ci
npm run build
npm test
```

可直接用浏览器打开 `build/Artikel thrower.html` 离线游玩。要预览静态站点，可以用 Python 3 在本机提供网页服务。

```sh
python -m http.server 8080 --bind 127.0.0.1 --directory docs
```

打开 [本地预览](http://127.0.0.1:8080/)。浏览器按来源保存进度，离线文件、本地服务与公开网址的存档各自独立。

## 工程结构

| 目录 | 内容 |
| --- | --- |
| [src](src/) | 游戏界面、投掷与音效、积分、换装、复习和存档 |
| [data](data/) | 分级词库、场景与物件映射、[词表来源](data/sources.json) |
| [assets](assets/) | 场景图集、3D 模型、手持物与字体 |
| [tools](tools/) | 网站打包、资源压缩、[模型重建](tools/MODELING.md)和换装试投预览 |
| [tests](tests/README.md) | 词库、学习逻辑、存档、移动端和桌面端回归测试 |
| [docs](docs/) | GitHub Pages 发布文件，由构建命令生成 |

修改题目时请保留已有的词条和关卡 ID，让旧进度继续对应原词条。每个场景先学 7 组新词，再进行综合挑战、错词挑战和章节考试。[课程编排](src/course.cjs)组合这些关卡，[复习算法](src/learning.js)安排下次练习时间。

## 构建和验证

| 命令 | 作用 |
| --- | --- |
| `npm run build` | 重新编码网页图片和模型，生成 `docs/`、离线游戏与可下载词库 |
| `npm run build:offline` | 只生成 `build/Artikel thrower.html` 和 `build/vocabulary.html` |
| `npm run build:preview` | 生成 `build/preview.html`，单独预览衣柜和投掷动作 |
| `npm test` | 检查词汇、关卡、答题、振动与本机存档 |
| `npm run test:pages` | 在与线上一致的项目子路径中检查网页是否可玩 |
| `npm run test:full` | 进一步检查换装、反馈、屏幕尺寸、全部关卡和词库 |

首次运行浏览器测试前执行 `npx playwright install chromium`。常规构建使用仓库中的模型和字体，只有重建这些资源时才需要对应的 Python 工具。

### 更新网站

修改源文件后执行 `npm run build` 并运行测试。核对网页后，将源文件和更新的 `docs/` 一起提交到 `main`。GitHub Pages 从 `main` 的 `/docs` 发布。请保留 `docs/.nojekyll` 和相对资源路径。开发依赖、个人素材、测试输出与本地文件不属于发行包。

## 开源许可

本项目的原创代码、构建脚本、测试和配套开发文档采用 [MIT 许可证](LICENSE)。你可以使用、修改、分发和商用这些代码，包括将其用于闭源项目。分发副本或实质性部分时，请保留版权声明和许可声明。

词库、美术、模型、字体和第三方代码有各自的授权范围。复用这些内容或发布包含它们的游戏时，请先查看[资源来源与许可](THIRD_PARTY_NOTICES.md)。

## 参与改进

欢迎通过 [Issues](https://github.com/HuGuanlin/artikel-thrower/issues) 反馈问题，或提交 Pull Request。纠正词条时请附上德语名词、关卡及可核对的出处。修改代码后请运行 `npm test`，涉及界面时再运行 `npm run build` 和 `npm run test:pages`。请勿提交个人照片、密钥或本机存档。
