import { Tool } from '@modelcontextprotocol/sdk/types.js';
/**
 * Emoji and sticker management tools
 */
export declare const emojiTools: Tool[];
export declare function executeEmojiTool(name: string, args: Record<string, unknown>): Promise<string>;
