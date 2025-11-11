# 智能旅行助手 - Travel AI Assistant

一个基于 React 和 TypeScript 开发的智能旅行规划应用，通过阿里云百炼大模型技术帮助用户简化旅行规划过程，生成个性化行程，并提供费用管理功能。

## 核心功能

### 1. 智能行程规划
- 通过语音或文字输入旅行需求（目的地、日期、预算、同行人数、偏好等）
- AI 自动生成个性化旅行路线，包括交通、住宿、景点、餐厅等详细信息
- 支持行程的查看、编辑和保存

### 2. 费用预算与管理
- AI 进行初步预算分析
- 支持语音记录旅行开销
- 可视化费用分布图表
- 实时预算使用进度监控

### 3. 用户管理与数据存储
- 用户注册登录系统
- 本地数据存储与管理
- 支持多设备数据同步（需配置API）
- 个性化设置管理

## 技术栈

- **前端框架**: React 18 + TypeScript
- **构建工具**: Vite
- **路由**: React Router DOM
- **状态管理**: React Context API
- **UI组件**: Material-UI + 自定义组件
- **语音识别**: react-speech-recognition (浏览器内置)
- **图表可视化**: Recharts
- **样式**: CSS3 + 响应式设计
- **AI接口**: 阿里云百炼API (使用fetch API实现兼容模式调用)

## 快速开始

### 前提条件

- Node.js 16+
- npm 或 yarn

### 安装步骤

1. 克隆项目
```bash
git clone https://github.com/your-username/travel-ai-assistant.git
cd travel-ai-assistant
```

2. 安装依赖
```bash
npm install
# 或
yarn install
```

3. 启动开发服务器
```bash
npm run dev
# 或
yarn dev
```

4. 构建生产版本
```bash
npm run build
# 或
yarn build
```

5. 预览生产版本
```bash
npm run preview
# 或
yarn preview
```

## API 配置

本应用需要配置以下 API 密钥才能启用完整功能：

1. **阿里云百炼API**: 用于智能行程规划和预算分析
2. **科大讯飞 API**: 用于高级语音识别（可选，默认使用浏览器内置语音识别）
3. **高德地图 API**: 用于地图服务（可选）

### 配置方法

1. 登录应用
2. 前往「设置中心」
3. 在「API 设置」部分输入您的 API 密钥
4. 保存设置

## 演示账号

为了方便体验，您可以使用以下演示账号：

- **邮箱**: demo@example.com
- **密码**: demo123456

## 项目结构

```
├── public/              # 静态资源
├── src/
│   ├── assets/          # 项目资源文件
│   ├── components/      # 可复用组件
│   ├── contexts/        # React Context 状态管理
│   ├── hooks/           # 自定义 React Hooks
│   ├── pages/           # 页面组件
│   ├── services/        # API 服务
│   ├── types/           # TypeScript 类型定义
│   ├── utils/           # 工具函数
│   ├── App.tsx          # 应用入口组件
│   ├── index.css        # 全局样式
│   └── main.tsx         # 应用入口文件
├── .gitignore           # Git 忽略文件
├── index.html           # HTML 模板
├── package.json         # 项目配置
├── tsconfig.json        # TypeScript 配置
├── tsconfig.node.json   # Vite TypeScript 配置
├── vite.config.ts       # Vite 配置
└── README.md            # 项目说明
```

## 功能使用说明

### 1. 行程规划
- 在「行程规划」页面，您可以：
  - 通过表单输入或语音输入旅行需求
  - 点击「生成行程」按钮获取 AI 生成的行程建议
  - 保存行程到您的账户
  - 查看和管理已保存的行程

### 2. 费用管理
- 在「费用管理」页面，您可以：
  - 为特定行程添加费用记录
  - 使用语音快速记录费用
  - 查看费用分布图表
  - 监控预算使用情况

### 3. 个人设置
- 在「设置」页面，您可以：
  - 配置 API 密钥
  - 设置语言和货币偏好
  - 切换主题模式
  - 管理通知设置

## 浏览器支持

- Chrome (最新2个版本)
- Firefox (最新2个版本)
- Safari (最新2个版本)
- Edge (最新2个版本)

## 注意事项

1. **API 密钥安全**: 所有 API 密钥仅存储在您的浏览器本地存储中，不会上传到任何服务器
2. **语音识别**: 浏览器内置语音识别功能可能受网络环境和浏览器支持影响
3. **数据存储**: 默认使用浏览器本地存储，清除浏览器数据可能导致应用数据丢失
4. **离线使用**: 基本功能支持离线使用，但 AI 相关功能需要网络连接

## License

MIT License

## 联系我们

如有问题或建议，请通过以下方式联系我们：

- GitHub Issues: https://github.com/travel-ai-assistant/travel-ai-assistant/issues
- Email: support@travel-ai-assistant.com
