# 智能旅行助手应用

## 项目介绍

智能旅行助手是一款基于React开发的Web应用，帮助用户规划旅行行程、管理预算，并提供语音交互功能。

## 功能特性

- 用户注册和登录系统
- 智能行程规划（基于AI）
- 旅行预算管理
- **语音输入和识别**（使用浏览器内置Web Speech API）
- 响应式设计，支持移动端和桌面端
- 自动保存行程数据

## 技术栈

- **前端框架**: React 18
- **状态管理**: React Context API
- **路由**: React Router
- **语音识别**: Web Speech API (react-speech-recognition)
- **AI服务**: 阿里云百炼 API
- **UI组件**: 自定义组件库
- **样式**: CSS Modules
- **构建工具**: Vite

## 快速开始

### 前提条件

- Node.js 16+
- npm 8+

### 安装步骤

1. 克隆仓库
```bash
git clone https://github.com/your-username/travel-ai-assistant.git
cd travel-ai-assistant
```

2. 安装依赖
```bash
npm install
```

3. 启动开发服务器
```bash
npm run dev
```

4. 构建生产版本
```bash
npm run build
```

## API 配置

### 必要的API密钥

1. **阿里云百炼 API**: 用于智能行程规划和预算分析
   - 访问 [阿里云百炼平台](https://bailian.aliyun.com/) 创建应用并获取 API Key

### 配置方法

1. 在应用中点击右上角的用户头像，选择"设置"
2. 在API设置部分输入您的阿里云百炼API密钥
3. 点击"保存设置"

## 使用说明

### 创建旅行计划

1. 登录应用后，在首页点击"创建新行程"
2. 输入目的地、日期范围、预算等信息
3. 使用语音输入功能（麦克风按钮）或直接输入旅行需求
4. 点击"生成行程"

### 管理预算

1. 在行程详情页点击"预算管理"
2. 添加、编辑或删除费用记录
3. 查看预算分析图表

### 语音功能

1. 点击麦克风图标开始录音
2. 清晰地说出您的旅行需求（支持中文和英文）
3. 松开麦克风图标结束录音
4. 系统会自动识别您的语音并填充到相应字段

## 浏览器兼容性

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## 常见问题

### 语音识别不工作

1. 确保您的浏览器支持Web Speech API
2. 检查是否授予了麦克风权限
3. 尝试在较安静的环境中使用
4. 确保您使用的是支持的语言（中文或英文）

### 行程生成失败

1. 检查您的阿里云百炼API密钥是否正确
2. 确保您的旅行需求描述清晰、完整
3. 尝试重新生成行程

## 许可证

MIT

## 贡献指南

欢迎贡献代码！请遵循以下步骤：

1. Fork 项目
2. 创建您的功能分支 (`git checkout -b feature/amazing-feature`)
3. 提交您的更改 (`git commit -m 'Add some amazing feature'`)
4. 推送到分支 (`git push origin feature/amazing-feature`)
5. 打开 Pull Request

## 联系方式

如有问题或建议，请通过以下方式联系我们：

- 邮箱: support@travelassistant.com
- GitHub: [your-username/travel-ai-assistant](https://github.com/your-username/travel-ai-assistant)