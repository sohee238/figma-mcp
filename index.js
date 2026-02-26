#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import fetch from "node-fetch";

const FIGMA_ACCESS_TOKEN = process.env.FIGMA_ACCESS_TOKEN;
const FIGMA_API_BASE = "https://api.figma.com/v1";

async function figmaRequest(path) {
  const response = await fetch(`${FIGMA_API_BASE}${path}`, {
    headers: { "X-Figma-Token": FIGMA_ACCESS_TOKEN },
  });
  if (!response.ok) {
    throw new Error(`Figma API error: ${response.status} ${response.statusText}`);
  }
  return response.json();
}

function extractFileKey(urlOrKey) {
  const match = urlOrKey.match(/figma\.com\/(?:file|design)\/([a-zA-Z0-9]+)/);
  return match ? match[1] : urlOrKey;
}

const server = new Server(
  { name: "figma-mcp", version: "1.0.0" },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "get_figma_file",
      description: "Figma 파일의 전체 구조와 노드 정보를 가져옵니다.",
      inputSchema: {
        type: "object",
        properties: {
          file_url: {
            type: "string",
            description: "Figma 파일 URL 또는 파일 키",
          },
        },
        required: ["file_url"],
      },
    },
    {
      name: "get_figma_node",
      description: "Figma 파일의 특정 노드(컴포넌트, 프레임 등) 정보를 가져옵니다.",
      inputSchema: {
        type: "object",
        properties: {
          file_url: {
            type: "string",
            description: "Figma 파일 URL 또는 파일 키",
          },
          node_id: {
            type: "string",
            description: "노드 ID",
          },
        },
        required: ["file_url", "node_id"],
      },
    },
    {
      name: "get_figma_comments",
      description: "Figma 파일의 댓글 목록을 가져옵니다.",
      inputSchema: {
        type: "object",
        properties: {
          file_url: {
            type: "string",
            description: "Figma 파일 URL 또는 파일 키",
          },
        },
        required: ["file_url"],
      },
    },
    {
      name: "post_figma_comment",
      description: "Figma 파일에 댓글을 작성합니다.",
      inputSchema: {
        type: "object",
        properties: {
          file_url: {
            type: "string",
            description: "Figma 파일 URL 또는 파일 키",
          },
          message: {
            type: "string",
            description: "댓글 내용",
          },
        },
        required: ["file_url", "message"],
      },
    },
    {
      name: "get_figma_images",
      description: "Figma 파일의 이미지(PNG/SVG)를 추출합니다.",
      inputSchema: {
        type: "object",
        properties: {
          file_url: {
            type: "string",
            description: "Figma 파일 URL 또는 파일 키",
          },
          node_ids: {
            type: "string",
            description: "쉼표로 구분된 노드 ID 목록",
          },
          format: {
            type: "string",
            description: "이미지 형식 (png, svg, jpg, pdf)",
            enum: ["png", "svg", "jpg", "pdf"],
          },
        },
        required: ["file_url", "node_ids"],
      },
    },
    {
      name: "get_figma_components",
      description: "Figma 파일의 컴포넌트 목록을 가져옵니다.",
      inputSchema: {
        type: "object",
        properties: {
          file_url: {
            type: "string",
            description: "Figma 파일 URL 또는 파일 키",
          },
        },
        required: ["file_url"],
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    if (!FIGMA_ACCESS_TOKEN) {
      throw new Error("FIGMA_ACCESS_TOKEN 환경변수가 설정되지 않았습니다.");
    }

    if (name === "get_figma_file") {
      const fileKey = extractFileKey(args.file_url);
      const data = await figmaRequest(`/files/${fileKey}`);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                name: data.name,
                lastModified: data.lastModified,
                version: data.version,
                document: data.document,
              },
              null,
              2
            ),
          },
        ],
      };
    }

    if (name === "get_figma_node") {
      const fileKey = extractFileKey(args.file_url);
      const data = await figmaRequest(
        `/files/${fileKey}/nodes?ids=${args.node_id}`
      );
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(data.nodes, null, 2),
          },
        ],
      };
    }

    if (name === "get_figma_comments") {
      const fileKey = extractFileKey(args.file_url);
      const data = await figmaRequest(`/files/${fileKey}/comments`);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(data.comments, null, 2),
          },
        ],
      };
    }

    if (name === "post_figma_comment") {
      const fileKey = extractFileKey(args.file_url);
      const response = await fetch(
        `${FIGMA_API_BASE}/files/${fileKey}/comments`,
        {
          method: "POST",
          headers: {
            "X-Figma-Token": FIGMA_ACCESS_TOKEN,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ message: args.message }),
        }
      );
      if (!response.ok) {
        throw new Error(`댓글 작성 실패: ${response.status}`);
      }
      const data = await response.json();
      return {
        content: [
          {
            type: "text",
            text: `댓글이 작성되었습니다. ID: ${data.id}`,
          },
        ],
      };
    }

    if (name === "get_figma_images") {
      const fileKey = extractFileKey(args.file_url);
      const format = args.format || "png";
      const data = await figmaRequest(
        `/images/${fileKey}?ids=${args.node_ids}&format=${format}`
      );
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(data.images, null, 2),
          },
        ],
      };
    }

    if (name === "get_figma_components") {
      const fileKey = extractFileKey(args.file_url);
      const data = await figmaRequest(`/files/${fileKey}/components`);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(data.meta?.components || [], null, 2),
          },
        ],
      };
    }

    throw new Error(`알 수 없는 도구: ${name}`);
  } catch (error) {
    return {
      content: [{ type: "text", text: `오류: ${error.message}` }],
      isError: true,
    };
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);
