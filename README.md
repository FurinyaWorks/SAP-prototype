# Super Auto Pets — Golden Prototype（独立视觉与战斗节奏原型）

面向千星奇域版《Super Auto Pets》的独立可交互设计原型，用于低成本定型**全玩家旅程视觉标准**与**战斗冲击力节奏**，并输出同源 `draft` Golden Spec 供后续生产开发参考。

## 运行与验证

```bash
npm install
npm run dev      # 本地预览（默认启动 B 组初版动态金样 + 1x + Native 约束预览）
npm test         # 运行核心状态机、坐标换算、B/A 节奏曲线与双通道音频仲裁测试
npm run lint     # TypeScript 类型检查
npm run build    # 生产打包验证
```

## 覆盖范围

- **完整玩家旅程**：主菜单（单人竞技场 / 本地八席吃鸡）→ 商店编队与底部上下文操作 → 首次出战队伍命名 → 战斗演出（B 组初版冲击力 / A 组生产参照对比）→ 小局胜/负/平结算 → 整局终局结算（4 种终局状态）→ 图鉴（106 项分类结构与代表样本）、八席排行与极简正式设置。
- **生产约束快照来源**：内置于 `src/spec/goldenSpec.ts`（只读参照基线 `83402347b55d51ebaca644f782b6801e1ad3fd07`；1280×720 中心原点 Y↑、单控件组 ≤996、单容器 ≤48、13 槽动物共享池、15 个跨页复用节点、逐图元离散 Alpha 步长 32、双声部语义音频）。
- **交接边界**：本仓库仅为独立原型（不访问、不修改生产 SAP 或 STH 仓库）。所有调试工具标注 `PROTOTYPE_ONLY`，样本数据标注 `UI_MOCK_ONLY`，正式视觉与交互目标标注 `PRODUCT_TARGET`。导出的 Golden Spec 保持 `draft`，经 Owner 黑盒体验与白盒评审通过后方可进入第二棒生产施工。
