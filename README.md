# Cosmic Gravity Lab · 宇宙引力实验室

一个可交互的二维 / 三维牛顿引力 N 体模拟器，支持从 NASA/JPL Horizons 获取太阳和八大行星的三维状态向量。物理引擎使用原生 JavaScript 与 Velocity Verlet 积分器；二维视图使用 Canvas 2D，真实纹理三维太阳系使用 Three.js/WebGL。Three.js 与行星纹理通过 CDN 自动加载。

## 功能

- 双星系统、简化太阳系、三体问题、随机星团四种预设场景
- 2D / 3D 物理状态：位置、速度、引力、能量、动量和角动量
- 三维视角旋转、缩放、轨迹、速度矢量与天体选择
- 添加、编辑、删除天体；调整质量、三维位置、三维速度、半径和颜色
- N 体万有引力、Plummer 软化、Velocity Verlet 数值积分
- 三维距离碰撞合并（可关闭）
- 暂停、继续、单步前进、时间倍率、视图平移与缩放
- 总能量、动量模长、角动量模长和模拟时间诊断
- NASA/JPL Horizons：按日期获取太阳及八大行星的三维状态向量
- 保存到浏览器、导入 / 导出 JSON 场景
- 响应式布局；Node 内置测试；GitHub Pages 自动部署工作流

## 真实纹理太阳系视图

三维太阳系视图使用 Three.js/WebGL 球体渲染，加载太阳、水星、金星、地球、火星、木星、土星、天王星和海王星的表面纹理；地球额外叠加云层，土星显示行星环，并使用太阳点光源产生昼夜明暗。轨道距离仍以 AU 表示，行星显示半径经过视觉夸张，避免在太阳系总览中完全不可见。

行星纹理来自 [Solar System Scope Textures](https://www.solarsystemscope.com/textures/)，按其页面标注采用 **CC BY 4.0** 许可；纹理基于 NASA 地形与影像数据，部分颜色经过增强，部分区域存在推测填补。纹理通过网络自动加载，不需要用户手动下载。Three.js 模块通过 jsDelivr CDN 加载，因此首次进入三维视图需要网络连接。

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

## 使用 JPL 真实星历（文件导入）

由于 JPL Horizons 的 API 不允许直接嵌入普通网站，网页不再从浏览器自动请求 API。请使用官方 Horizons 网页界面下载数据，再导入本项目：

1. 打开 [NASA/JPL Horizons](https://ssd.jpl.nasa.gov/horizons/app.html)。
2. 分别选择太阳（NAIF ID 10）和八大行星（水星 199、金星 299、地球 399、火星 499、木星 599、土星 699、天王星 799、海王星 899），每个天体单独生成一个文件。
3. 每次查询统一设置：Ephemeris Type = **Vector Table**；Center = **Solar System Barycenter (SSB / 500@0)**；Start = 页面所选日期，Stop = 次日，Step = 1 d；Reference Plane = **FRAME**；Reference System = **ICRF**；Aberration Correction = **NONE**；Vector Table = **2**；Output Units = **AU-D**（也支持 KM-S）；CSV Format = **YES**；输出选择 **Download/Save**。
4. 下载得到 9 个原始 TXT 文件后，回到本项目，选择同一个日期，点击“导入 JPL 文件”，一次性选择这 9 个文件。
5. 页面识别文件中的目标天体 ID 和单位，换算为 AU、年、太阳质量单位后建立三维太阳系。

请保留 Horizons 下载的原始 TXT 文件，不要用 Excel 另存。所有文件必须使用相同日期、SSB 原点和坐标参考设置。官方操作说明：[Horizons Manual](https://ssd.jpl.nasa.gov/horizons/manual.html)；[Web Interface Tutorial](https://ssd.jpl.nasa.gov/horizons/tutorial.html)。

## 重要的模型边界

“JPL 星历展示”和“从星历初始状态继续积分”是两件不同的事：

- JPL 星历是指定日期的真实天体状态向量，由 JPL Horizons 系统提供。
- 点击播放后，轨道由本项目的简化牛顿 N 体模型继续计算。它不等同于 JPL 的高精度行星历表，也没有完整复现其全部摄动模型和数值积分设置。
- 当前星历导入范围为太阳和八大行星；暂不包含月球、小行星、彗星和行星卫星。位置与速度来自 JPL Horizons，质量采用代码内的近似标准质量比，并非由该接口逐次查询。
- 轨道计算采用 AU、年、太阳质量单位，使用 (G=4\pi^2)；时间步长为一天。碰撞合并默认关闭。
- 3D 视图使用 Canvas 的交互式三维投影，不是 WebGL 实体渲染。天体尺寸为示意性标记，不按真实物理半径同比例绘制。

## 物理模型

三维 Plummer-softened Newtonian acceleration：

\[
\mathbf a_i=G\sum_{j\ne i}m_j
\frac{\mathbf r_j-\mathbf r_i}{(|\mathbf r_j-\mathbf r_i|^2+\epsilon^2)^{3/2}}.
\]

时间推进使用 Velocity Verlet。碰撞合并采用质量加权位置与速度，并以半径平方和的平方根近似合并后的显示半径。

## 目录

- `src/physics/`：三维兼容的引力、积分器和系统状态
- `src/ephemeris/jpl-horizons.js`：JPL Horizons 状态向量客户端
- `src/main.js`：应用入口、三维投影与 UI 交互
- `tests/`：物理内核自动化测试
- `.github/workflows/deploy.yml`：测试与 Pages 部署
