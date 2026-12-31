# Cosmic Gravity Lab · 宇宙引力实验室

一个可交互的二维 N 体牛顿引力模拟器。使用原生 JavaScript、Canvas 2D 和 Velocity Verlet 积分器构建，无需前端框架或运行时依赖。

## 功能

- 双星系统、简化太阳系、三体问题、随机星团四种预设场景
- 添加、编辑、删除天体；调整质量、位置、速度、半径和颜色
- N 体万有引力、Plummer 软化、Velocity Verlet 数值积分
- 碰撞合并、轨迹、速度矢量、引力连线和天体标签
- 暂停、继续、单步前进、时间倍率、视图平移与缩放
- 总能量、动量模长、角动量和模拟时间诊断
- 保存到浏览器、导入/导出 JSON 场景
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

## GitHub Pages 部署

将项目推送到 `main` 分支后，GitHub Actions 会运行测试并自动部署静态站点。首次使用时，请在仓库 Settings → Pages → Build and deployment 中选择 **GitHub Actions**。

## 物理模型说明

每个天体遵循二维牛顿引力模型。为避免点质量在极近距离导致数值发散，采用 Plummer softening：

\[
\mathbf a_i=G\sum_{j\ne i}m_j\frac{\mathbf r_j-\mathbf r_i}{(|\mathbf r_j-\mathbf r_i|^2+\epsilon^2)^{3/2}}.
\]

时间推进使用 Velocity Verlet。碰撞合并采用质量加权位置与速度，并以半径平方和的平方根近似合并后的显示半径。此项目是教学用二维模型，不提供真实天体星历，也不考虑广义相对论、潮汐耗散或三维倾角。

## 目录

- `src/physics/`：引力、积分器和系统状态
- `src/main.js`：应用入口与 Canvas/UI 交互
- `tests/`：物理内核自动化测试
- `.github/workflows/deploy.yml`：测试与 Pages 部署
