import { Tool } from '@modelcontextprotocol/sdk/types.js';
/**
 * Poll management tools
 */
export declare const pollTools: Tool[];
export declare function executePollTool(name: string, args: Record<string, unknown>): Promise<string>;
