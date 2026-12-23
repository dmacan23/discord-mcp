import { Tool } from '@modelcontextprotocol/sdk/types.js';
/**
 * Stage instance management tools
 */
export declare const stageTools: Tool[];
export declare function executeStageTool(name: string, args: Record<string, unknown>): Promise<string>;
