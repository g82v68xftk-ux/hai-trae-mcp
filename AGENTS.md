<!-- gitnexus:start -->
# GitNexus MCP

This project is indexed by GitNexus as **s30** (18 symbols, 37 relationships, 3 execution flows).

## Always Start Here

1. **Read `gitnexus://repo/{name}/context`** — codebase overview + check index freshness
2. **Match your task to a skill below** and **read that skill file**
3. **Follow the skill's workflow and checklist**

> If step 1 warns the index is stale, run `npx gitnexus analyze` in the terminal first.

## Skills

| Task | Read this skill file |
|------|---------------------|
| Understand architecture / "How does X work?" | `.claude/skills/gitnexus/gitnexus-exploring/SKILL.md` |
| Blast radius / "What breaks if I change X?" | `.claude/skills/gitnexus/gitnexus-impact-analysis/SKILL.md` |
| Trace bugs / "Why is X failing?" | `.claude/skills/gitnexus/gitnexus-debugging/SKILL.md` |
| Rename / extract / split / refactor | `.claude/skills/gitnexus/gitnexus-refactoring/SKILL.md` |
| Tools, resources, schema reference | `.claude/skills/gitnexus/gitnexus-guide/SKILL.md` |
| Index, status, clean, wiki CLI commands | `.claude/skills/gitnexus/gitnexus-cli/SKILL.md` |

<!-- gitnexus:end -->

---

# SSH MCP - 云服务器管理

## 服务器配置

配置文件: `ssh-mcp/ssh-config.toml`（需要自行创建，参考 `ssh-config.toml.example`）

| 服务器名 | IP | 用户 | 用途 |
|---------|-----|------|------|
| your-server | your-ip | your-user | 云服务器 |

## 可用工具

| 工具 | 功能 | 参数 |
|------|------|------|
| `ssh_exec` | 执行远程命令 | server, command, timeout |
| `ssh_upload` | 上传文件 | server, localPath, remotePath |
| `ssh_download` | 下载文件 | server, remotePath, localPath |
| `ssh_list` | 列出目录内容 | server, remotePath |
| `ssh_status` | 检查连接状态 | server |

---

# TRAE Forum MCP - 论坛自动化

## 快速切换板块

| 板块名称 | 工具调用 |
|---------|---------|
| 首页 | `forum_goto(category="首页")` |
| 话题 | `forum_goto(category="话题")` |
| 官方公告 | `forum_goto(category="官方公告")` |
| 新手入门 | `forum_goto(category="新手入门")` |
| 官方活动 | `forum_goto(category="官方活动")` |
| 帮助与支持 | `forum_goto(category="帮助与支持")` |
| 产品建议 | `forum_goto(category="产品建议")` |
| 技巧分享 | `forum_goto(category="技巧分享")` |
| 案例与作品 | `forum_goto(category="案例与作品")` |
| 互动交流 | `forum_goto(category="互动交流")` |
| 社区福利活动 | `forum_goto(category="社区福利活动")` |
| 企业版专区 | `forum_goto(category="企业版专区")` |
| 社区精选 | `forum_goto(category="社区精选")` |
| 我的帖子 | `forum_goto(category="我的帖子")` |
| 我的消息 | `forum_goto(category="我的消息")` |

## 可用工具

| 工具 | 功能 | 参数 |
|------|------|------|
| `forum_navigate` | 导航到指定URL | url |
| `forum_goto` | 快速切换板块 | category |
| `forum_list_categories` | 列出所有板块 | 无 |
| `forum_snapshot` | 获取页面快照 | 无 |
| `forum_get_page_info` | 获取页面信息 | 无 |
| `forum_click` | 点击元素 | selector |
| `forum_fill` | 输入文本 | selector, text |
| `forum_get_content` | 获取页面内容 | 无 |
| `forum_evaluate` | 执行JS | script |
| `forum_wait` | 等待元素 | selector, timeout |
| `forum_reply` | 回复帖子 | content, reply_to_post(可选) |
| `forum_submit_reply` | 提交回复 | 无 |
| `forum_like` | 点赞帖子 | post_id(可选) |
| `forum_like_all` | 一键点赞所有 | 无 |
| `forum_create_post` | 发帖 | title, content, category |
| `forum_submit_post` | 提交帖子 | 无 |
| `forum_close` | 关闭浏览器 | 无 |

## 发帖板块选择

根据用户意图选择合适的板块：
- **技巧分享**: TRAE 使用技巧、快捷键、配置教程等
- **案例与作品**: 项目展示、作品分享、开发案例
- **互动交流**: 日常交流、新人报到、闲聊
- **产品建议**: 功能建议、改进意见、Bug 反馈
- **帮助与支持**: 使用问题、技术求助
