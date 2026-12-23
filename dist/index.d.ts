import { Server } from '@modelcontextprotocol/sdk/server/index.js';
/**
 * Create and configure the MCP server for Discord management
 */
export declare function createMCPServer(): Server;
/**
 * Start the MCP server with stdio transport
 */
export declare function startMCPServer(server: Server): Promise<void>;
