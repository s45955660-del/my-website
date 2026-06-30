# 宠物伴读

面向小学 1-6 年级学生的数字宠物成长激励系统。通过陪伴型数字宠物，将日常学习表现转化为可视化成长过程。

## 技术栈

- React + Vite + TypeScript
- Tailwind CSS
- Framer Motion（动画）
- react-router-dom
- React Context + localStorage

## 快速开始

```bash
npm install
npm run dev
```

## 页面

| 路由 | 说明 |
|------|------|
| `/` | 首页 - 班级宠物墙 + 快速录入 |
| `/pet/:id` | 宠物详情 - 动态宠物、荣誉墙、成长记录 |

## 核心功能

- 8 种原创 SVG 宠物，待机动画 + 点击互动
- 成长阶段：成长蛋 → 幼年期 → 成长期 → 闪耀期 → 荣耀期 → 传奇期
- 成就荣誉墙（学习 / 品德 / 成长）
- 装扮系统（围巾、帽子、眼镜、勋章）
- 只鼓励不惩罚，累计成长
- 数据 localStorage 持久化
