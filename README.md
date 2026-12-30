# MC皮肤工坊

把喜欢的角色变成《我的世界》高清皮肤。上传一张角色设定图，即可生成 64×64 / 128×128 的 Minecraft 皮肤，支持网易式六层叠层、粗/细胳膊、多种制作模式、角色类型与表情，并自带三端桌面程序与在线试衣间。

> 本仓库为 MC皮肤工坊 官网页面展示仓库；三端安装包与在线更新清单统一托管在官网，下载按钮已指向官网直链。

## 在线体验与下载

- 官网首页：https://37snq2wonyb8byzhh8v.traesite.cn
- Windows 安装包：https://37snq2wonyb8byzhh8v.traesite.cn/downloads/MC-Skin-Workshop-Setup.exe
- Android arm64 APK：https://37snq2wonyb8byzhh8v.traesite.cn/downloads/MC-Skin-Workshop-Android-arm64.apk
- Linux x64 便携包：https://37snq2wonyb8byzhh8v.traesite.cn/downloads/MC-Skin-Workshop-Linux-x64.tar.gz
- 更新清单：https://37snq2wonyb8byzhh8v.traesite.cn/downloads/update.json

当前版本：**v1.1.0**

## 主要功能

- **五模式制作**：AI 理解精绘、真实、动漫、Q 版、简普
- **角色规格**：男 / 女 / Furry 三类角色，17 项表情（默认跟随原图 + 16 种表情预设）
- **高清皮肤**：64×64 与 128×128 两种尺寸，支持粗胳膊 / 细胳膊、叠层开关
- **六层叠层**：头发、外套、左右袖、左右裤腿等完整叠层，支持局部外层立体发束
- **海报与配图**：拍立得海报、无限随机专属海报、AI 场景角色配图
- **在线 3D 试衣间**：网页内直接旋转预览皮肤效果
- **三端可用**：Windows 安装向导版、Android arm64、Linux x64 便携版
- **应用内自动更新**：启动时自动检测新版本，可后台下载并自动安装重启，也可选择稍后更新

## 页面预览

| 真实模式 | 动漫模式 | Q 版模式 | 简普模式 |
| --- | --- | --- | --- |
| ![真实模式](assets/gallery-classic.png) | ![动漫模式](assets/gallery-anime.png) | ![Q版模式](assets/gallery-pixel.png) | ![简普模式](assets/gallery-flat.png) |

![官网图标](assets/app-icon.png)

## 仓库内容

本仓库仅包含官网静态页面：

- `index.html`：官网首页、功能展示、在线试衣间、三端下载与安装说明
- `main.js`：页面交互、下载大小检测、彩蛋互动等脚本
- `style.css`：像素风页面样式
- `assets/`：页面图标、展示图片、皮肤预览素材与 3D 试衣间脚本

三端安装包体积较大，未放入 Git 仓库，请通过官网下载链接获取。

## 更新方式

官网发布新版本后会同步更新 `update.json`，已安装的 Windows / Android / Linux 客户端会在启动时自动检测并提示更新，无需手动卸载重装。

## 技术栈

- HTML / CSS / 原生 JavaScript
- WebGL 在线 3D 皮肤预览
- Windows：Python + pywebview + PyInstaller
- Android：Java WebView + Chaquopy
- Linux：便携 Python 运行时 + 浏览器应用窗口

## 版权说明

页面设计、文案与展示素材归 MC皮肤工坊 所有，仅供展示与下载使用。
