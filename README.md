# Cosmic Gravity Lab · 宇宙引力实验室

一个可交互的二维 / 三维牛顿引力 N 体模拟器。物理引擎使用原生 JavaScript 与 Velocity Verlet 积分器；二维视图使用 Canvas 2D，三维太阳系使用 Three.js/WebGL。

## 功能

- 双星系统、简化太阳系、三体问题、随机星团等预设场景
- 太阳系自动加载：根据日期和低精度开普勒轨道根数计算太阳及八大行星状态，无需手动下载星历
- 真实纹理三维行星：太阳、水星、金星、地球、火星、木星、土星、天王星、海王星
- 地球云层、土星环、太阳光照、球面昼夜明暗、行星自转和轨道参考线
- 目标环绕与自由漫游相机；鼠标旋转、平移、滚轮调整相机距离
- 时间与观测控制：播放倍率、暂停、单步推进；太阳系按日 / 周 / 月 / 年快进，其他场景按物理积分步推进
- 太阳系模拟时间从所选星历日期起算，日期显示随真实积分时间更新；快进通过 Velocity Verlet 子步积分，不直接修改时间标签
- 开普勒第一定律实验：调节初始条件，实时分析圆形、椭圆、抛物线和双曲线轨道
- 开普勒第二定律实验：将数值轨迹切分为等时间区间，显示扫掠扇形、测量面积速度并比较守恒误差
- N 体万有引力、Plummer 软化、Velocity Verlet 数值积分和三维碰撞合并
- 添加、编辑、删除天体；调整质量、位置、速度、半径和颜色
- 轨迹、速度矢量、引力连线、物理诊断、场景保存和 JSON 导入导出

## 真实纹理太阳系

三维太阳系通过 Three.js/WebGL 绘制球体，并加载各行星的经纬度纹理贴图。行星尺寸会进行视觉夸张和最小屏幕尺寸补偿，避免在太阳系总览中完全不可见；轨道位置仍以 AU 为单位。放大观察时可以看到更完整的表面纹理。

纹理来自 [Solar System Scope Textures](https://www.solarsystemscope.com/textures/)，按其页面标注采用 **Creative Commons Attribution 4.0 International (CC BY 4.0)** 许可。分发时保留来源署名和许可证链接。该纹理包基于 NASA 地形与影像数据，但部分颜色经过增强，部分未测绘区域存在推测填补；气态巨行星的外观也属于代表性贴图，不是实时大气影像。

部署时，GitHub Actions 从 Solar System Scope 官方纹理主机下载所需的 11 张 2K 贴图，并将其作为 GitHub Pages 的同源静态资源发布；浏览器不再直接跨域请求第三方纹理服务器。首次本地运行 `npm run serve` 时也会自动准备这些文件（需要 Node.js 网络访问权限）。纹理文件保存在 `assets/textures/solar-system/`，该目录由下载脚本生成，不提交二进制副本。Three.js 本身仍通过 jsDelivr / unpkg 加载。

纹理署名：Planet and space textures by Solar System Scope (https://www.solarsystemscope.com/textures/), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).

## 太阳系轨道数据边界

当前太阳系初始位置使用低精度开普勒轨道根数近似计算，适合教学和可视化，约覆盖 1800–2050 年，不等同于 JPL DE 高精度星历。点击播放后，轨道由本项目的简化牛顿 N 体模型继续积分，因此长期演化会逐渐偏离真实行星历表。

## 本地运行

推荐 Node.js 20+：

```bash
npm run serve
```

打开 `http://localhost:4173`。

## 测试

```bash
npm test
```

## 目录

- `src/physics/`：三维兼容的引力、积分器和系统状态
- `src/ephemeris/orbital-elements.js`：自动计算太阳系行星初始状态
- `src/render/solar-system-3d.js`：Three.js 真实纹理太阳系渲染
- `src/main.js`：应用入口、相机交互与 UI
- `src/view/time-control.js`：受步数上限保护的模拟时间推进
- `tests/`：物理内核与源码语法测试
- `.github/workflows/deploy.yml`：测试与 GitHub Pages 部署
