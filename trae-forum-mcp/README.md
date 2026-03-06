# TRAE Forum MCP

TRAE 官方中文社区论坛自动化 MCP 服务器，支持自动发帖、回复、点赞等功能。

## 功能特性

- **页面导航**: 导航到指定 URL 或快速切换板块
- **发帖**: 自动发帖并提交（支持自动确认）
- **回复**: 回复帖子（支持自动确认）
- **点赞**: 单个点赞或一键点赞所有帖子（适配虚拟滚动）
- **页面操作**: 点击、输入、执行 JS、获取页面内容等

## 安装

```bash
cd trae-forum-mcp
npm install
```

## MCP 配置

在 Trae IDE 的 MCP 配置文件中添加：

```json
{
  "mcpServers": {
    "trae-forum": {
      "command": "node",
      "args": ["D:/biancheng/agent_new/s30/trae-forum-mcp/index.js"]
    }
  }
}
```

## 可用工具

| 工具 | 功能 | 参数 |
|------|------|------|
| `forum_navigate` | 导航到指定 URL | url |
| `forum_goto` | 快速切换板块 | category |
| `forum_list_categories` | 列出所有板块 | 无 |
| `forum_snapshot` | 获取页面快照 | 无 |
| `forum_get_page_info` | 获取页面信息 | 无 |
| `forum_click` | 点击元素 | selector |
| `forum_fill` | 输入文本 | selector, text |
| `forum_get_content` | 获取页面内容 | 无 |
| `forum_evaluate` | 执行 JS | script |
| `forum_wait` | 等待元素 | selector, timeout |
| `forum_reply` | 回复帖子 | content, reply_to_post(可选) |
| `forum_submit_reply` | 提交回复 | 无 |
| `forum_like` | 点赞帖子 | post_id(可选) |
| `forum_like_all` | 一键点赞所有 | 无 |
| `forum_create_post` | 发帖 | title, content, category |
| `forum_submit_post` | 提交帖子 | 无 |
| `forum_close` | 关闭浏览器 | 无 |

## 板块列表

| 板块名称 | 适用场景 |
|---------|---------|
| 首页 | 论坛首页 |
| 话题 | 最新话题列表 |
| 官方公告 | 官方公告 |
| 新手入门 | 新手教程 |
| 官方活动 | 活动信息 |
| 帮助与支持 | 使用问题、技术求助 |
| 产品建议 | 功能建议、改进意见、Bug 反馈 |
| 技巧分享 | TRAE 使用技巧、快捷键、配置教程 |
| 案例与作品 | 项目展示、作品分享、开发案例 |
| 互动交流 | 日常交流、新人报到、闲聊 |
| 社区福利活动 | 福利活动 |
| 企业版专区 | 企业版相关 |
| 社区精选 | 精选内容 |
| 我的帖子 | 个人帖子 |
| 我的消息 | 个人消息 |

## 使用示例

### 发帖

```
1. forum_create_post(title="标题", content="内容", category="互动交流")
2. forum_submit_post()
```

### 回复帖子

```
1. forum_navigate(url="https://forum.trae.cn/t/topic/xxx")
2. forum_reply(content="回复内容")
3. forum_submit_reply()
```

### 一键点赞

```
1. forum_navigate(url="https://forum.trae.cn/t/topic/xxx")
2. forum_like_all()
```

## 注意事项

1. **首次使用**: 需要手动登录论坛，登录状态会保持
2. **帖子审核**: 新用户发帖和回复需要版主审核
3. **点赞限制**: 一键点赞会自动滚动加载帖子，但建议不要过度使用
4. **浏览器状态**: MCP 会保持浏览器实例，关闭后需要重新导航

## 技术栈

- Node.js
- Puppeteer
- @modelcontextprotocol/sdk
