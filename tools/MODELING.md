# 重建角色和第一人称手部

网页运行时直接读取已打包的模型。修改造型或手部动作时，可在项目根目录执行以下命令。已验证的环境为 Python 3.13.3、NumPy 2.3.1 和 SciPy 1.16.3。

```sh
python -m pip install numpy==2.3.1 scipy==1.16.3
python tools/build_character02.py
python tools/build_hand.py
```

默认写入项目下的 `build/`，重复运行会覆盖该目录下的同名结果。`assets/models/` 中的原文件保持不变。

| 输出 | 用途 | 网格数 | 三角面数 |
|---|---|---:|---:|
| `character02.glb` | 衣柜中的全身角色 | 44 | 13,172 |
| `player-hand.glb` | 游戏中的右手与前臂，手持物由游戏单独加载 | 11 | 1,828 |
| `preview-hand.glb` | 手部预览模型，含独立的握持示例物 | 12 | 2,244 |

只需游戏手部时运行 `python tools/build_hand.py --grip-only`。只需预览模型时使用 `--preview-only`。

## 结构与纹理

- `build_character02.py` 通过截面定义头部、头发、衣领、衣袖、衣身、手臂和裤腿等形体。角色面向 +Z，+Y 向上。修改服装可从 `polo()`、`arm()` 和 `trousers()` 开始。
- 角色生成需要保留 `assets/models/character02.glb`。脚本只从中读出已有的 `body`、`head` 两张内嵌纹理，直接在内存中复用。脚本会核对头部纹理、顶点和 UV 坐标的摘要，以免换装时意外改变脸部。无需另备图片或图像解码器。
- `build_hand.py` 根据手掌和手指的截面生成模型。手指与指甲的 `Release` 变形权重从 0 到 1，对应握持到伸展。修改握持位置或出手姿势可从 `fingers()` 开始。手部使用顶点颜色和材质，无需纹理。
- `model_geometry.py` 连接截面并计算法线、索引和贴图坐标。`model_glb.py` 处理 GLB 封装、嵌入纹理和对比检查。

## 核对原版

以下命令仅在内存中重建模型，并与 `assets/models/` 下的同名文件对比。检查内容包括解析后的 glTF 元数据和整个二进制缓冲区。修改模型参数或切换数值库版本后，检查可能报告预期中的差异。

```sh
python -B tools/build_character02.py --check
python -B tools/build_hand.py --check
```
