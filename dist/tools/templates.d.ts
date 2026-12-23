import { Tool } from '@modelcontextprotocol/sdk/types.js';
/**
 * Server template management tools
 */
export declare const templateTools: Tool[];
export declare function executeTemplateTool(name: string, args: Record<string, unknown>): Promise<string>;
