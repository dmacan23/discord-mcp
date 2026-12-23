import { Tool } from '@modelcontextprotocol/sdk/types.js';
/**
 * Direct message tools - send DMs to server members
 */
export declare const dmTools: Tool[];
export declare function executeDmTool(name: string, args: Record<string, unknown>): Promise<string>;
