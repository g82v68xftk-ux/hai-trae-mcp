# TRAE MCP Tools

MCP 工具集合，包含 GitNexus 代码知识图谱、SSH 云服务器管理、TRAE 论坛自动化等功能。

## 项目结构

```
s30/
├── .claude/                 # Claude 技能配置
│   └── skills/
│       └── gitnexus/        # GitNexus 相关技能
├── trae-forum-mcp/          # TRAE 论坛自动化 MCP
│   ├── index.js             # MCP 服务器入口
│   ├── package.json
│   └── README.md
├── ssh-mcp/                 # SSH 云服务器管理 MCP
│   ├── index.js
│   ├── ssh-config.toml      # 服务器配置（需自行创建）
│   └── ssh-config.toml.example
├── CLAUDE.md                # Claude 项目规则
├── AGENTS.md                # Agent 项目规则
└── README.md                # 本文件
```

## MCP 服务器

### 1. GitNexus MCP

代码知识图谱，支持代码搜索、依赖分析、影响分析、重构等。

配置：
```json
{
  "mcpServers": {
    "gitnexus": {
      "command": "npx",
      "args": ["-y", "gitnexus-mcp", "D:/biancheng/agent_new/s30"]
    }
  }
}
```

### 2. SSH MCP

云服务器管理，支持远程命令执行、文件上传下载等。

配置：
```json
{
  "mcpServers": {
    "ssh": {
      "command": "node",
      "args": ["D:/biancheng/agent_new/s30/ssh-mcp/index.js"]
    }
  }
}
```

使用前需创建 `ssh-mcp/ssh-config.toml`：
```toml
[[servers]]
name = "your-server"
host = "your-ip"
user = "your-user"
```

### 3. TRAE Forum MCP

TRAE 官方中文社区论坛自动化，支持发帖、回复、点赞等。

配置：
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

## TRAE Forum MCP 功能

| 工具 | 功能 |
|------|------|
| `forum_navigate` | 导航到指定 URL |
| `forum_goto` | 快速切换板块 |
| `forum_create_post` | 发帖 |
| `forum_submit_post` | 提交帖子 |
| `forum_reply` | 回复帖子 |
| `forum_submit_reply` | 提交回复 |
| `forum_like` | 点赞帖子 |
| `forum_like_all` | 一键点赞所有 |
| `forum_close` | 关闭浏览器 |

### 发帖板块

| 板块 | 适用场景 |
|------|---------|
| 技巧分享 | TRAE 使用技巧、配置教程 |
| 案例与作品 | 项目展示、作品分享 |
| 互动交流 | 日常交流、新人报到 |
| 产品建议 | 功能建议、Bug 反馈 |
| 帮助与支持 | 使用问题、技术求助 |

## 安装依赖

```bash
# TRAE Forum MCP
cd trae-forum-mcp && npm install

# SSH MCP
cd ssh-mcp && npm install
```

## 注意事项

1. **TRAE Forum MCP**: 首次使用需要手动登录论坛
2. **SSH MCP**: 需要配置服务器信息才能使用
3. **GitNexus MCP**: 需要 Node.js 18+ 环境
