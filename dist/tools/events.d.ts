import { Tool } from '@modelcontextprotocol/sdk/types.js';
/**
 * Scheduled event management tools
 */
export declare const eventTools: Tool[];
export declare function executeEventTool(name: string, args: Record<string, unknown>): Promise<string>;
