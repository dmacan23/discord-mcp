import { Tool } from '@modelcontextprotocol/sdk/types.js';
/**
 * Discord server onboarding configuration tools
 */
export declare const onboardingTools: Tool[];
export declare function executeOnboardingTool(name: string, args: Record<string, unknown>): Promise<string>;
