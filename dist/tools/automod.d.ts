import { Tool } from '@modelcontextprotocol/sdk/types.js';
/**
 * Auto-moderation tools for managing Discord AutoMod rules
 */
export declare const automodTools: Tool[];
export declare function executeAutomodTool(name: string, args: Record<string, unknown>): Promise<string>;
