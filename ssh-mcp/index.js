#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { Client } from 'ssh2';
import SftpClient from 'ssh2-sftp-client';
import fs from 'fs';
import path from 'path';
import toml from 'toml';

let CONFIG_PATH = process.env.SSH_CONFIG_PATH || path.join(process.cwd(), 'ssh-config.toml');
CONFIG_PATH = CONFIG_PATH.replace(/\//g, path.sep);
console.error(`Config path: ${CONFIG_PATH}`);

let connections = new Map();
let config = null;

function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const content = fs.readFileSync(CONFIG_PATH, 'utf-8');
      config = toml.parse(content);
      return config;
    }
  } catch (err) {
    console.error(`Failed to load config: ${err.message}`);
  }
  return { servers: {} };
}

async function getConnection(serverName) {
  if (connections.has(serverName)) {
    return connections.get(serverName);
  }

  if (!config) {
    loadConfig();
  }

  const serverConfig = config.servers?.[serverName];
  if (!serverConfig) {
    throw new Error(`Server "${serverName}" not found in config`);
  }

  return new Promise((resolve, reject) => {
    const conn = new Client();
    const connInfo = {
      host: serverConfig.host,
      port: serverConfig.port || 22,
      username: serverConfig.username,
    };

    if (serverConfig.privateKey) {
      connInfo.privateKey = fs.readFileSync(serverConfig.privateKey);
      if (serverConfig.passphrase) {
        connInfo.passphrase = serverConfig.passphrase;
      }
    } else if (serverConfig.password) {
      connInfo.password = serverConfig.password;
    }

    conn.on('ready', () => {
      connections.set(serverName, conn);
      resolve(conn);
    });

    conn.on('error', (err) => {
      reject(new Error(`SSH connection error: ${err.message}`));
    });

    conn.connect(connInfo);
  });
}

async function execCommand(serverName, command, timeout = 30000) {
  const conn = await getConnection(serverName);
  
  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      reject(new Error(`Command execution timeout after ${timeout}ms`));
    }, timeout);

    conn.exec(command, (err, stream) => {
      if (err) {
        clearTimeout(timeoutId);
        reject(err);
        return;
      }

      let stdout = '';
      let stderr = '';

      stream.on('close', (code, signal) => {
        clearTimeout(timeoutId);
        resolve({
          stdout: stdout.trim(),
          stderr: stderr.trim(),
          exitCode: code,
          signal: signal
        });
      });

      stream.on('data', (data) => {
        stdout += data.toString();
      });

      stream.stderr.on('data', (data) => {
        stderr += data.toString();
      });
    });
  });
}

async function uploadFile(serverName, localPath, remotePath) {
  const sftp = new SftpClient();
  
  try {
    const conn = await getConnection(serverName);
    const serverConfig = config.servers?.[serverName];
    
    const connInfo = {
      host: serverConfig.host,
      port: serverConfig.port || 22,
      username: serverConfig.username,
    };

    if (serverConfig.privateKey) {
      connInfo.privateKey = fs.readFileSync(serverConfig.privateKey);
      if (serverConfig.passphrase) {
        connInfo.passphrase = serverConfig.passphrase;
      }
    } else if (serverConfig.password) {
      connInfo.password = serverConfig.password;
    }

    await sftp.connect(connInfo);
    await sftp.put(localPath, remotePath);
    
    return { success: true, message: `File uploaded to ${remotePath}` };
  } finally {
    await sftp.end();
  }
}

async function downloadFile(serverName, remotePath, localPath) {
  const sftp = new SftpClient();
  
  try {
    const serverConfig = config.servers?.[serverName];
    
    const connInfo = {
      host: serverConfig.host,
      port: serverConfig.port || 22,
      username: serverConfig.username,
    };

    if (serverConfig.privateKey) {
      connInfo.privateKey = fs.readFileSync(serverConfig.privateKey);
      if (serverConfig.passphrase) {
        connInfo.passphrase = serverConfig.passphrase;
      }
    } else if (serverConfig.password) {
      connInfo.password = serverConfig.password;
    }

    await sftp.connect(connInfo);
    await sftp.get(remotePath, localPath);
    
    return { success: true, message: `File downloaded to ${localPath}` };
  } finally {
    await sftp.end();
  }
}

async function listDirectory(serverName, remotePath) {
  const sftp = new SftpClient();
  
  try {
    const serverConfig = config.servers?.[serverName];
    
    const connInfo = {
      host: serverConfig.host,
      port: serverConfig.port || 22,
      username: serverConfig.username,
    };

    if (serverConfig.privateKey) {
      connInfo.privateKey = fs.readFileSync(serverConfig.privateKey);
      if (serverConfig.passphrase) {
        connInfo.passphrase = serverConfig.passphrase;
      }
    } else if (serverConfig.password) {
      connInfo.password = serverConfig.password;
    }

    await sftp.connect(connInfo);
    const list = await sftp.list(remotePath);
    
    return {
      success: true,
      path: remotePath,
      items: list.map(item => ({
        name: item.name,
        type: item.type,
        size: item.size,
        modifyTime: item.modifyTime
      }))
    };
  } finally {
    await sftp.end();
  }
}

async function checkStatus(serverName) {
  try {
    if (connections.has(serverName)) {
      return {
        connected: true,
        server: serverName,
        message: 'Connection active'
      };
    }

    await getConnection(serverName);
    return {
      connected: true,
      server: serverName,
      message: 'Connection established successfully'
    };
  } catch (err) {
    return {
      connected: false,
      server: serverName,
      message: err.message
    };
  }
}

const server = new Server(
  {
    name: 'ssh-mcp',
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
        name: 'ssh_exec',
        description: 'Execute a command on a remote server via SSH',
        inputSchema: {
          type: 'object',
          properties: {
            server: {
              type: 'string',
              description: 'Server name as defined in ssh-config.toml',
            },
            command: {
              type: 'string',
              description: 'Command to execute on the remote server',
            },
            timeout: {
              type: 'number',
              description: 'Timeout in milliseconds (default: 30000)',
            },
          },
          required: ['server', 'command'],
        },
      },
      {
        name: 'ssh_upload',
        description: 'Upload a file to a remote server via SFTP',
        inputSchema: {
          type: 'object',
          properties: {
            server: {
              type: 'string',
              description: 'Server name as defined in ssh-config.toml',
            },
            localPath: {
              type: 'string',
              description: 'Local file path to upload',
            },
            remotePath: {
              type: 'string',
              description: 'Remote destination path',
            },
          },
          required: ['server', 'localPath', 'remotePath'],
        },
      },
      {
        name: 'ssh_download',
        description: 'Download a file from a remote server via SFTP',
        inputSchema: {
          type: 'object',
          properties: {
            server: {
              type: 'string',
              description: 'Server name as defined in ssh-config.toml',
            },
            remotePath: {
              type: 'string',
              description: 'Remote file path to download',
            },
            localPath: {
              type: 'string',
              description: 'Local destination path',
            },
          },
          required: ['server', 'remotePath', 'localPath'],
        },
      },
      {
        name: 'ssh_list',
        description: 'List contents of a directory on a remote server',
        inputSchema: {
          type: 'object',
          properties: {
            server: {
              type: 'string',
              description: 'Server name as defined in ssh-config.toml',
            },
            remotePath: {
              type: 'string',
              description: 'Remote directory path to list',
            },
          },
          required: ['server', 'remotePath'],
        },
      },
      {
        name: 'ssh_status',
        description: 'Check SSH connection status to a remote server',
        inputSchema: {
          type: 'object',
          properties: {
            server: {
              type: 'string',
              description: 'Server name as defined in ssh-config.toml',
            },
          },
          required: ['server'],
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'ssh_exec': {
        const result = await execCommand(args.server, args.command, args.timeout);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }
      case 'ssh_upload': {
        const result = await uploadFile(args.server, args.localPath, args.remotePath);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }
      case 'ssh_download': {
        const result = await downloadFile(args.server, args.remotePath, args.localPath);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }
      case 'ssh_list': {
        const result = await listDirectory(args.server, args.remotePath);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }
      case 'ssh_status': {
        const result = await checkStatus(args.server);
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
  loadConfig();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('SSH MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
