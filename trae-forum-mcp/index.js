#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import puppeteer from 'puppeteer';
import os from 'os';
import path from 'path';

const FORUM_URL = 'https://forum.trae.cn/';
const CHROME_DEBUG_PORT = 9222;

let browser = null;
let page = null;

function getChromeUserDataDir() {
  const platform = os.platform();
  const homeDir = os.homedir();
  
  if (platform === 'win32') {
    return path.join(homeDir, 'AppData', 'Local', 'Google', 'Chrome', 'User Data');
  } else if (platform === 'darwin') {
    return path.join(homeDir, 'Library', 'Application Support', 'Google', 'Chrome');
  } else {
    return path.join(homeDir, '.config', 'google-chrome');
  }
}

async function ensureBrowser() {
  if (!browser) {
    try {
      browser = await puppeteer.connect({
        browserURL: `http://127.0.0.1:${CHROME_DEBUG_PORT}`,
        defaultViewport: null
      });
      const pages = await browser.pages();
      page = pages[0] || await browser.newPage();
    } catch (e) {
      browser = await puppeteer.launch({
        headless: false,
        defaultViewport: null,
        args: [
          '--start-maximized',
          `--remote-debugging-port=${CHROME_DEBUG_PORT}`,
          `--user-data-dir=${getChromeUserDataDir()}`
        ]
      });
      const pages = await browser.pages();
      page = pages[0] || await browser.newPage();
    }
  }
  return { browser, page };
}

async function navigate(url) {
  await ensureBrowser();
  const targetUrl = url || FORUM_URL;
  await page.goto(targetUrl, { waitUntil: 'networkidle2' });
  return {
    success: true,
    url: page.url(),
    title: await page.title()
  };
}

async function takeSnapshot() {
  await ensureBrowser();
  const snapshot = await page.evaluate(() => {
    const getElementInfo = (el) => {
      const info = {
        tagName: el.tagName.toLowerCase(),
        attributes: {},
        text: '',
        children: []
      };
      
      for (const attr of el.attributes) {
        info.attributes[attr.name] = attr.value;
      }
      
      for (const child of el.children) {
        if (child.nodeType === Node.ELEMENT_NODE) {
          info.children.push(getElementInfo(child));
        }
      }
      
      if (el.children.length === 0 && el.textContent) {
        info.text = el.textContent.trim().substring(0, 200);
      }
      
      return info;
    };

    const focusableElements = [];
    const selectors = ['a', 'button', 'input', 'textarea', 'select', '[role="button"]', '[onclick]'];
    selectors.forEach(sel => {
      document.querySelectorAll(sel).forEach(el => {
        focusableElements.push({
          tagName: el.tagName.toLowerCase(),
          text: el.textContent?.trim().substring(0, 100) || '',
          id: el.id || '',
          className: el.className || '',
          href: el.href || '',
          type: el.type || '',
          selector: el.id ? `#${el.id}` : 
                   el.className ? `${el.tagName.toLowerCase()}.${el.className.split(' ')[0]}` :
                   el.tagName.toLowerCase()
        });
      });
    });

    return {
      url: window.location.href,
      title: document.title,
      bodyText: document.body.innerText.substring(0, 10000),
      interactiveElements: focusableElements.slice(0, 100)
    };
  });
  
  return {
    success: true,
    snapshot
  };
}

async function getPageInfo() {
  await ensureBrowser();
  return {
    url: page.url(),
    title: await page.title(),
    viewport: page.viewport()
  };
}

async function clickElement(selector) {
  await ensureBrowser();
  await page.waitForSelector(selector, { timeout: 10000 });
  await page.click(selector);
  return { success: true, message: `Clicked element: ${selector}` };
}

async function fillElement(selector, text) {
  await ensureBrowser();
  await page.waitForSelector(selector, { timeout: 10000 });
  await page.type(selector, text);
  return { success: true, message: `Filled element: ${selector}` };
}

async function getContent() {
  await ensureBrowser();
  const content = await page.evaluate(() => {
    return {
      text: document.body.innerText,
      html: document.body.innerHTML.substring(0, 50000)
    };
  });
  return {
    success: true,
    url: page.url(),
    content
  };
}

async function evaluateScript(script) {
  await ensureBrowser();
  const result = await page.evaluate(script);
  return {
    success: true,
    result
  };
}

async function waitForSelector(selector, timeout = 10000) {
  await ensureBrowser();
  await page.waitForSelector(selector, { timeout });
  return { success: true, message: `Element found: ${selector}` };
}

async function closeBrowser() {
  if (browser) {
    await browser.close();
    browser = null;
    page = null;
    return { success: true, message: 'Browser closed' };
  }
  return { success: true, message: 'No browser to close' };
}

const CATEGORIES = {
  '首页': '/',
  '话题': '/latest',
  '官方公告': '/c/4-category/4',
  '新手入门': '/c/5-category/5',
  '官方活动': '/c/6-category/6',
  '帮助与支持': '/c/7-category/7',
  '产品建议': '/c/8-category/8',
  '技巧分享': '/c/9-category/9',
  '案例与作品': '/c/10-category/10',
  '互动交流': '/c/11-category/11',
  '社区福利活动': '/c/29-category/29',
  '企业版专区': '/c/30-category/30',
  '社区精选': '/c/31-category/31',
  '我的帖子': '/u/海之战士/activity/drafts',
  '我的消息': '/u/海之战士/messages',
};

async function gotoCategory(category) {
  await ensureBrowser();
  const path = CATEGORIES[category];
  if (!path) {
    return { 
      success: false, 
      error: `Unknown category: ${category}`,
      availableCategories: Object.keys(CATEGORIES)
    };
  }
  const url = `https://forum.trae.cn${path}`;
  await page.goto(url, { waitUntil: 'networkidle2' });
  return {
    success: true,
    category,
    url: page.url(),
    title: await page.title()
  };
}

async function listCategories() {
  return {
    success: true,
    categories: Object.keys(CATEGORIES).map(name => ({
      name,
      path: CATEGORIES[name]
    }))
  };
}

async function replyToPost(content, replyToPostNumber = null) {
  await ensureBrowser();
  
  try {
    let replyButtonSelector;
    if (replyToPostNumber) {
      replyButtonSelector = `#post_${replyToPostNumber} .post-action-menu__reply`;
    } else {
      replyButtonSelector = '.btn.btn-icon-text.post-action-menu__reply.reply.create.fade-out.btn-flat';
    }
    
    await page.waitForSelector(replyButtonSelector, { timeout: 10000 });
    await page.click(replyButtonSelector);
    
    await page.waitForSelector('.d-editor-input', { timeout: 10000 });
    
    await page.evaluate((replyContent) => {
      const editor = document.querySelector('.d-editor-input');
      if (editor) {
        editor.focus();
        editor.innerHTML = `<p>${replyContent}</p>`;
        
        const inputEvent = new InputEvent('input', {
          bubbles: true,
          cancelable: true,
          data: replyContent
        });
        editor.dispatchEvent(inputEvent);
        
        const changeEvent = new Event('change', { bubbles: true });
        editor.dispatchEvent(changeEvent);
      }
    }, content);
    
    await new Promise(resolve => setTimeout(resolve, 500));
    
    return {
      success: true,
      message: '回复内容已填入，请检查后手动点击提交按钮',
      content: content,
      submitButtonSelector: '.btn.btn-icon-text.btn-primary.create',
      closeButtonSelector: '.btn.no-text.btn-icon.btn-transparent.close'
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

async function submitReply() {
  await ensureBrowser();
  
  try {
    const submitSelector = '.btn.btn-icon-text.btn-primary.create';
    await page.waitForSelector(submitSelector, { timeout: 5000 });
    await page.click(submitSelector);
    
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const confirmModal = await page.$('.modal.d-modal.post-enqueued-modal, .modal .btn-primary');
    if (confirmModal) {
      const confirmBtn = await page.$('.modal .btn.btn-primary');
      if (confirmBtn) {
        const btnText = await page.evaluate(el => el.textContent.trim(), confirmBtn);
        if (btnText === '确定') {
          await confirmBtn.click();
          await new Promise(resolve => setTimeout(resolve, 1000));
          return {
            success: true,
            message: '回复已提交并确认',
            confirmed: true,
            url: page.url()
          };
        }
      }
    }
    
    return {
      success: true,
      message: '回复已提交',
      confirmed: false,
      url: page.url()
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

async function likePost(postId) {
  await ensureBrowser();
  
  try {
    let selector;
    if (postId) {
      selector = `#${postId} .post-action-menu__like.toggle-like`;
    } else {
      selector = '.post-action-menu__like.toggle-like';
    }
    
    await page.waitForSelector(selector, { timeout: 5000 });
    
    const likeStatus = await page.evaluate((sel) => {
      const btn = document.querySelector(sel);
      if (btn) {
        return {
          found: true,
          hasLiked: btn.classList.contains('has-like'),
          title: btn.title
        };
      }
      return { found: false };
    }, selector);
    
    if (!likeStatus.found) {
      return { success: false, error: '未找到点赞按钮' };
    }
    
    if (likeStatus.hasLiked) {
      return {
        success: true,
        message: '已经点赞过了',
        alreadyLiked: true,
        postId
      };
    }
    
    await page.click(selector);
    await new Promise(resolve => setTimeout(resolve, 500));
    
    return {
      success: true,
      message: '点赞成功',
      alreadyLiked: false,
      postId
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

async function likeAllPosts() {
  await ensureBrowser();
  
  try {
    // 论坛使用虚拟滚动，只有可见帖子才有点赞按钮
    // 策略：边滚动边点赞
    let totalLiked = 0;
    let totalAlreadyLiked = 0;
    let scrollY = 0;
    const scrollStep = 800; // 每次滚动的像素
    let noNewPostsCount = 0;
    const maxNoNewPosts = 3; // 连续3次没有新帖子就停止
    
    while (noNewPostsCount < maxNoNewPosts) {
      // 获取当前可见的未点赞帖子
      const visiblePosts = await page.evaluate(() => {
        const likeButtons = document.querySelectorAll('.post-action-menu__like.toggle-like');
        const toLike = [];
        
        likeButtons.forEach(btn => {
          const hasLiked = btn.classList.contains('has-like');
          const post = btn.closest('[id^="post_"]');
          if (!hasLiked && post && !post.classList.contains('post-stream--cloaked')) {
            toLike.push(post.id);
          }
        });
        
        return toLike;
      });
      
      if (visiblePosts.length === 0) {
        noNewPostsCount++;
      } else {
        noNewPostsCount = 0;
        
        // 点赞当前可见的帖子
        for (const postId of visiblePosts) {
          const selector = `#${postId} .post-action-menu__like.toggle-like`;
          try {
            await page.click(selector);
            totalLiked++;
            await new Promise(resolve => setTimeout(resolve, 400));
          } catch (e) {
            // 忽略失败
          }
        }
      }
      
      // 滚动到下一个位置
      scrollY += scrollStep;
      await page.evaluate((y) => {
        window.scrollTo(0, y);
      }, scrollY);
      
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // 检查是否到达底部
      const scrollInfo = await page.evaluate(() => ({
        scrollY: window.scrollY,
        scrollHeight: document.body.scrollHeight,
        innerHeight: window.innerHeight
      }));
      
      if (scrollInfo.scrollY + scrollInfo.innerHeight >= scrollInfo.scrollHeight - 100) {
        // 到达底部，再尝试点赞一次
        const finalPosts = await page.evaluate(() => {
          const likeButtons = document.querySelectorAll('.post-action-menu__like.toggle-like');
          const toLike = [];
          
          likeButtons.forEach(btn => {
            const hasLiked = btn.classList.contains('has-like');
            const post = btn.closest('[id^="post_"]');
            if (!hasLiked && post) {
              toLike.push(post.id);
            }
          });
          
          return toLike;
        });
        
        for (const postId of finalPosts) {
          const selector = `#${postId} .post-action-menu__like.toggle-like`;
          try {
            await page.click(selector);
            totalLiked++;
            await new Promise(resolve => setTimeout(resolve, 400));
          } catch (e) {}
        }
        break;
      }
    }
    
    return {
      success: true,
      message: `点赞完成: 新点赞 ${totalLiked} 个`,
      likedCount: totalLiked
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

const POST_CATEGORIES = {
  '技巧分享': '/c/9-category/9',
  '案例与作品': '/c/10-category/10',
  '互动交流': '/c/11-category/11',
  '产品建议': '/c/8-category/8',
  '帮助与支持': '/c/7-category/7',
};

async function createPost(title, content, category) {
  await ensureBrowser();
  
  try {
    let categoryPath = POST_CATEGORIES[category];
    if (!categoryPath) {
      return {
        success: false,
        error: `不支持的板块: ${category}`,
        availableCategories: Object.keys(POST_CATEGORIES)
      };
    }
    
    const categoryUrl = `https://forum.trae.cn${categoryPath}`;
    await page.goto(categoryUrl, { waitUntil: 'networkidle2' });
    
    await page.waitForSelector('#create-topic', { timeout: 10000 });
    await page.click('#create-topic');
    
    await page.waitForSelector('#reply-title', { timeout: 10000 });
    
    await page.type('#reply-title', title);
    await new Promise(resolve => setTimeout(resolve, 500));
    
    await page.evaluate((postContent) => {
      const editor = document.querySelector('.d-editor-input');
      if (editor) {
        editor.focus();
        editor.innerHTML = `<p>${postContent}</p>`;
        const inputEvent = new InputEvent('input', {
          bubbles: true,
          cancelable: true,
          data: postContent
        });
        editor.dispatchEvent(inputEvent);
      }
    }, content);
    
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return {
      success: true,
      message: '帖子内容已填入，请检查后手动点击"创建话题"按钮提交',
      title,
      content,
      category,
      submitButtonSelector: '.btn.btn-icon-text.btn-primary.create'
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

async function submitPost() {
  await ensureBrowser();
  
  try {
    const submitSelector = '.btn.btn-icon-text.btn-primary.create';
    await page.waitForSelector(submitSelector, { timeout: 5000 });
    await page.click(submitSelector);
    
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const confirmModal = await page.$('.modal.d-modal.post-enqueued-modal, .modal .btn-primary');
    if (confirmModal) {
      const confirmBtn = await page.$('.modal .btn.btn-primary');
      if (confirmBtn) {
        const btnText = await page.evaluate(el => el.textContent.trim(), confirmBtn);
        if (btnText === '确定') {
          await confirmBtn.click();
          await new Promise(resolve => setTimeout(resolve, 1000));
          return {
            success: true,
            message: '帖子已发布并确认',
            confirmed: true,
            url: page.url()
          };
        }
      }
    }
    
    return {
      success: true,
      message: '帖子已发布',
      confirmed: false,
      url: page.url()
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

const server = new Server(
  {
    name: 'trae-forum-mcp',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'forum_navigate',
        description: 'Navigate to TRAE forum or a specific URL',
        inputSchema: {
          type: 'object',
          properties: {
            url: {
              type: 'string',
              description: 'URL to navigate to (default: https://forum.trae.cn/)',
            },
          },
          required: [],
        },
      },
      {
        name: 'forum_goto',
        description: '快速切换到指定板块',
        inputSchema: {
          type: 'object',
          properties: {
            category: {
              type: 'string',
              description: '板块名称: 首页, 话题, 官方公告, 新手入门, 官方活动, 帮助与支持, 产品建议, 技巧分享, 案例与作品, 互动交流, 社区福利活动, 企业版专区, 社区精选, 我的帖子, 我的消息',
            },
          },
          required: ['category'],
        },
      },
      {
        name: 'forum_list_categories',
        description: '列出所有可用的板块',
        inputSchema: {
          type: 'object',
          properties: {},
          required: [],
        },
      },
      {
        name: 'forum_snapshot',
        description: 'Take a snapshot of the current page - returns page structure and interactive elements',
        inputSchema: {
          type: 'object',
          properties: {},
          required: [],
        },
      },
      {
        name: 'forum_get_page_info',
        description: 'Get current page information (URL, title, viewport)',
        inputSchema: {
          type: 'object',
          properties: {},
          required: [],
        },
      },
      {
        name: 'forum_click',
        description: 'Click an element on the page using CSS selector',
        inputSchema: {
          type: 'object',
          properties: {
            selector: {
              type: 'string',
              description: 'CSS selector of the element to click',
            },
          },
          required: ['selector'],
        },
      },
      {
        name: 'forum_fill',
        description: 'Fill text into an input element',
        inputSchema: {
          type: 'object',
          properties: {
            selector: {
              type: 'string',
              description: 'CSS selector of the input element',
            },
            text: {
              type: 'string',
              description: 'Text to fill into the element',
            },
          },
          required: ['selector', 'text'],
        },
      },
      {
        name: 'forum_get_content',
        description: 'Get the full content of the current page',
        inputSchema: {
          type: 'object',
          properties: {},
          required: [],
        },
      },
      {
        name: 'forum_evaluate',
        description: 'Execute JavaScript in the browser and return the result',
        inputSchema: {
          type: 'object',
          properties: {
            script: {
              type: 'string',
              description: 'JavaScript code to execute',
            },
          },
          required: ['script'],
        },
      },
      {
        name: 'forum_wait',
        description: 'Wait for an element to appear on the page',
        inputSchema: {
          type: 'object',
          properties: {
            selector: {
              type: 'string',
              description: 'CSS selector of the element to wait for',
            },
            timeout: {
              type: 'number',
              description: 'Timeout in milliseconds (default: 10000)',
            },
          },
          required: ['selector'],
        },
      },
      {
        name: 'forum_close',
        description: 'Close the browser',
        inputSchema: {
          type: 'object',
          properties: {},
          required: [],
        },
      },
      {
        name: 'forum_reply',
        description: '回复当前帖子，打开回复编辑器并填入内容',
        inputSchema: {
          type: 'object',
          properties: {
            content: {
              type: 'string',
              description: '回复内容',
            },
            reply_to_post: {
              type: 'number',
              description: '可选：指定回复的帖子编号（楼层号）',
            },
          },
          required: ['content'],
        },
      },
      {
        name: 'forum_submit_reply',
        description: '提交回复（在 forum_reply 之后调用）',
        inputSchema: {
          type: 'object',
          properties: {},
          required: [],
        },
      },
      {
        name: 'forum_like',
        description: '点赞指定帖子',
        inputSchema: {
          type: 'object',
          properties: {
            post_id: {
              type: 'string',
              description: '帖子ID (如 post_1), 不填则点赞第一个帖子',
            },
          },
          required: [],
        },
      },
      {
        name: 'forum_like_all',
        description: '一键点赞当前页面所有未点赞的帖子（用于刷徽章）',
        inputSchema: {
          type: 'object',
          properties: {},
          required: [],
        },
      },
      {
        name: 'forum_create_post',
        description: '发帖 - 根据内容选择合适板块发布话题。可选板块: 技巧分享, 案例与作品, 互动交流, 产品建议, 帮助与支持',
        inputSchema: {
          type: 'object',
          properties: {
            title: {
              type: 'string',
              description: '帖子标题',
            },
            content: {
              type: 'string',
              description: '帖子内容',
            },
            category: {
              type: 'string',
              description: '板块名称，可选: 技巧分享, 案例与作品, 互动交流, 产品建议, 帮助与支持',
            },
          },
          required: ['title', 'content', 'category'],
        },
      },
      {
        name: 'forum_submit_post',
        description: '提交帖子（在 forum_create_post 之后调用）',
        inputSchema: {
          type: 'object',
          properties: {},
          required: [],
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'forum_navigate': {
        const result = await navigate(args.url);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }
      case 'forum_goto': {
        const result = await gotoCategory(args.category);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }
      case 'forum_list_categories': {
        const result = await listCategories();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }
      case 'forum_snapshot': {
        const result = await takeSnapshot();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }
      case 'forum_get_page_info': {
        const result = await getPageInfo();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }
      case 'forum_click': {
        const result = await clickElement(args.selector);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }
      case 'forum_fill': {
        const result = await fillElement(args.selector, args.text);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }
      case 'forum_get_content': {
        const result = await getContent();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }
      case 'forum_evaluate': {
        const result = await evaluateScript(args.script);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }
      case 'forum_wait': {
        const result = await waitForSelector(args.selector, args.timeout);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }
      case 'forum_close': {
        const result = await closeBrowser();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }
      case 'forum_reply': {
        const result = await replyToPost(args.content, args.reply_to_post);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }
      case 'forum_submit_reply': {
        const result = await submitReply();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }
      case 'forum_like': {
        const result = await likePost(args.post_id);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }
      case 'forum_like_all': {
        const result = await likeAllPosts();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }
      case 'forum_create_post': {
        const result = await createPost(args.title, args.content, args.category);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }
      case 'forum_submit_post': {
        const result = await submitPost();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({ error: error.message }, null, 2),
        },
      ],
      isError: true,
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('TRAE Forum MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
