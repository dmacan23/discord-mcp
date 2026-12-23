import { Tool } from '@modelcontextprotocol/sdk/types.js';
/**
 * Member management tools
 */
export declare const memberTools: Tool[];
export declare function executeMemberTool(name: string, args: Record<string, unknown>): Promise<string>;
