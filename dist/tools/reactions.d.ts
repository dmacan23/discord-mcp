import { Tool } from '@modelcontextprotocol/sdk/types.js';
/**
 * Reaction tools - get reaction data from messages
 */
export declare const reactionTools: Tool[];
export declare function executeReactionTool(name: string, args: Record<string, unknown>): Promise<string>;
