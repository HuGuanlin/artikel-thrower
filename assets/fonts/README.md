# 游戏字体

游戏和试投预览可直接使用本目录中的两个 WOFF2 文件。构建页面时不需要安装 Python，也不会联网获取字体。

| 文件 | 字体系列与上游来源 | 授权与版权声明 |
|---|---|---|
| `NotoSansSC.woff2` | [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc)，随附子集基于 2.04 版 | [OFL.txt](OFL.txt) |
| `NotoSansLatin.woff2` | [Noto Sans](https://github.com/google/fonts/tree/main/ofl/notosans)，随附子集基于 2.015 版 | [OFL-Latin.txt](OFL-Latin.txt) |

两份字体均使用 SIL Open Font License 1.1。分发时请一并保留对应授权文件和版权声明。子集保留 400 到 900 的可变字重，默认字重为 400，字宽为正常值。处理过程保留原有版权与许可元数据，移除竖排专用表并压缩为 WOFF2。

## 可选的字体重建

准备两份原始可变字重 TrueType 字体。可使用上表的上游链接查找文件。确认字体版本的许可和版权与本目录下的授权文件对应。在项目根目录执行以下命令，将参数替换为自己的输入文件路径。

```sh
python -m pip install fonttools==4.69.1 brotli==1.2.1
python assets/fonts/subset.py --sc "fonts/NotoSansSC.ttf" --latin "fonts/NotoSans.ttf"
```

建议使用 Python 3.10 或更新版本。脚本扫描 `src/`、`data/` 和 `tools/preview/` 的界面与课程文本，同时保留德语字母、扩展拉丁字符、组合音标、标点及常用符号。主字体没有的字符由第二份字体补齐。动态昵称中的生僻字可能使用系统字体。

脚本检查两份子集的字符覆盖、字重和许可信息后覆盖本目录中的 WOFF2，并输出 SHA-256。更换源字体版本、依赖版本或项目文本都会影响输出。
