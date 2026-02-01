# Word扩展 - Word文档查看插件

> 功能强大的Word文档插件，支持.doc和.docx格式的预览与查看

## ✨ 特性

- 📄 **完整格式支持** - 精准还原Word文档原貌，支持复杂元素
- ⚡ **渐进式加载** - 先显示缩略图，再加载完整内容
- 🎨 **格式保留** - 支持页眉页脚、表格、图片、分栏、文本框等
- 🌓 **主题支持** - 内置深色主题
- 📐 **数学公式** - 支持MathML数学公式渲染

## 📦 支持格式

| 格式 | 扩展名 | 查看 |
|------|--------|------|
| Word文档 | .docx | 完整格式渲染 ✅ |
| Word文档 | .doc | 纯文本提取 ⚠️ |

## 🚀 快速开始

### 安装依赖

```bash
npm install
```

### 配置Chrome路径

```bash
# Windows
set CHROME_PATH=C:\Program Files\Google\Chrome\Application\chrome.exe

# macOS
export CHROME_PATH=/Applications/Google Chrome.app/Contents/MacOS/Google Chrome

# Linux
export CHROME_PATH=/usr/bin/google-chrome
```

## 📖 使用说明

插件会自动识别Word文档并生成预览：

1. **缩略图生成** - 自动生成400x400的PNG预览图
2. **文档查看** - 点击文件打开完整查看器
3. **格式渲染** - DOCX文档保留完整格式，DOC显示纯文本

## 🎨 DOCX格式支持

- ✅ 页眉、页脚、脚注、尾注
- ✅ 分栏、文本框、形状、图表
- ✅ 标题、段落、列表的完整样式
- ✅ 粗体、斜体、下划线、删除线
- ✅ 图片（自动转换为base64）
- ✅ 表格（完整保留边框、合并单元格）
- ✅ 多种字体、颜色、对齐方式
- ✅ 数学公式（MathML）

## 🛠️ 技术栈

- **文档解析**: docx-preview, mammoth, word-extractor
- **缩略图生成**: puppeteer-core
- **运行环境**: Node.js v14.0+

## 📁 项目结构

```text
Word扩展/
├── js/           # Word文档解析器
├── thumbnail/    # 缩略图生成器
├── viewer/       # 文档查看器
└── manifest.json # 插件配置
```

## 📝 详细文档

查看 [项目说明.md](项目说明.md) 了解完整的技术文档和开发指南。

## 🔧 依赖说明

```json
{
  "docx-preview": "^0.3.0",
  "mammoth": "^1.6.0",
  "word-extractor": "^0.3.0",
  "puppeteer-core": "^21.0.0"
}
```

## ❓ 常见问题

**Q: 为什么需要Chrome浏览器?**
A: puppeteer-core使用Chrome进行HTML渲染，生成高质量预览图。

**Q: DOC格式为什么不保留格式?**
A: DOC是旧版二进制格式，建议转换为DOCX以获得完整体验。

## 📄 许可证

MPL-2.0 License

本项目采用 Mozilla 公共许可证 2.0，这意味着：

- 商业使用必须随附许可证和版权声明的副本
- 修改本项目代码必须开源
- 可以作为插件用于闭源软件

## 🤝 贡献

欢迎提交Issue和Pull Request!
