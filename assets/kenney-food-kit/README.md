# Kenney Food Kit 2.0

本目录收录 [Kenney 发布的 Food Kit](https://kenney-assets.itch.io/food-kit) 中的 GLB 模型、共享色表与原始 [CC0 许可说明](License.txt)。下载来源为 [OpenGameArt 模型压缩包](https://opengameart.org/sites/default/files/kenney_food-kit.zip)。

GLB 文件引用同目录下的 `Textures/colormap.png`。移动或导入模型时请一起保留这一层目录。游戏打包时只嵌入当前关卡用到的模型与色表。

| 游戏单词 | 物件文件 |
|---|---|
| Apfel | apple.glb |
| Tomate | tomato.glb |
| Brot | loaf.glb |
| Brötchen | loaf-round.glb |
| Milch | carton.glb |
| Käse | cheese-cut.glb |
| Ei | egg.glb |

部分其他物件由 [special-items.js](../../src/special-items.js) 构建。握姿、方向和尺寸在 [items.js](../../src/items.js) 中分别设置。只有缺少具体模型的词才使用带有德语名词的手持卡片。
