# figma-mcp

Claude와 Figma를 연결하는 MCP(Model Context Protocol) 서버입니다.

## 설치

```bash
npm install
```

## 사용 가능한 도구

| 도구 | 설명 |
|------|------|
| `get_figma_file` | Figma 파일 전체 구조 조회 |
| `get_figma_node` | 특정 노드(컴포넌트/프레임) 조회 |
| `get_figma_comments` | 댓글 목록 조회 |
| `post_figma_comment` | 댓글 작성 |
| `get_figma_images` | 이미지(PNG/SVG) 추출 |
| `get_figma_components` | 컴포넌트 목록 조회 |

## Claude Desktop 설정

`~/Library/Application Support/Claude/claude_desktop_config.json`에 추가:

```json
{
  "mcpServers": {
    "figma": {
      "command": "node",
      "args": ["/path/to/figma-mcp/index.js"],
      "env": {
        "FIGMA_ACCESS_TOKEN": "your-figma-token"
      }
    }
  }
}
```

## Figma 토큰 발급

Figma → 계정 설정 → Personal Access Tokens에서 발급
