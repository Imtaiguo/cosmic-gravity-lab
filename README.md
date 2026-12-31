# Cosmic Gravity Lab · 宇宙引力实验室

一个可交互的二维 / 三维牛顿引力 N 体模拟器，支持从 NASA/JPL Horizons 获取太阳和八大行星的三维状态向量。使用原生 JavaScript、Canvas 2D 和 Velocity Verlet 积分器构建，无需前端框架或运行时依赖。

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

## 使用 JPL 真实星历

1. 在页面上方选择日期。
2. 点击“加载 JPL 星历”，等待太阳和八大行星状态向量返回。
3. 页面以太阳系质心（SSB）为原点，使用 ICRF 参考系，并将数据统一换算为 AU、年和太阳质量单位。
4. 加载后可以观察三维位置，也可以从该时刻的状态向量继续运行本项目的牛顿 N 体模拟。

数据来自 [NASA/JPL Horizons API](https://ssd-api.jpl.nasa.gov/doc/horizons.html)。浏览器直接访问 JPL API 需要网络连接；若当前网络、浏览器跨域策略或 JPL 服务暂时阻止请求，页面会提示加载失败。该版本尚未配置代理服务。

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
