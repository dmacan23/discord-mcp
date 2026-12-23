import { Client, GatewayIntentBits, Partials, ChannelType, DiscordAPIError } from 'discord.js';
let client = null;
let guildId = null;
/**
 * Retry a function with exponential backoff on rate limit errors.
 * Handles both REST API (429) and gateway (opcode 8) rate limits.
 */
export async function withRetry(fn, maxRetries = 3, label = 'operation') {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            return await fn();
        }
        catch (err) {
            const message = err?.message || String(err);
            const isRateLimit = (err instanceof DiscordAPIError && err.status === 429) ||
                message.includes('rate limit') ||
                message.includes('Rate limit') ||
                err?.code === 'RateLimited';
            if (!isRateLimit || attempt === maxRetries) {
                throw err;
            }
            // Parse retry_after from the error if available, otherwise use exponential backoff
            const retryAfterMatch = message.match(/(?:Retry after|retry_after)\s*([\d.]+)/i);
            const retryAfterSec = retryAfterMatch ? parseFloat(retryAfterMatch[1]) : Math.pow(2, attempt + 1);
            const waitMs = Math.min(retryAfterSec * 1000 + 500, 60000); // Cap at 60s, add 500ms buffer
            console.error(`Rate limited on ${label} (attempt ${attempt + 1}/${maxRetries + 1}), retrying in ${(waitMs / 1000).toFixed(1)}s...`);
            await new Promise(resolve => setTimeout(resolve, waitMs));
        }
    }
    throw new Error(`Max retries exceeded for ${label}`);
}
let serverCache = null;
/**
 * Initialize the Discord client for MCP server
 * Uses minimal intents needed for server management
 */
export async function initializeClient() {
    const token = process.env['DISCORD_TOKEN'];
    guildId = process.env['DISCORD_GUILD_ID'] || null;
    if (!token) {
        throw new Error('DISCORD_TOKEN environment variable is required');
    }
    if (!guildId) {
        throw new Error('DISCORD_GUILD_ID environment variable is required');
    }
    client = new Client({
        intents: [
            GatewayIntentBits.Guilds,
            GatewayIntentBits.GuildMembers,
            GatewayIntentBits.GuildMessages,
            GatewayIntentBits.GuildModeration,
            GatewayIntentBits.MessageContent,
            GatewayIntentBits.GuildMessageReactions,
            GatewayIntentBits.GuildScheduledEvents,
            GatewayIntentBits.AutoModerationConfiguration,
            GatewayIntentBits.GuildWebhooks,
            GatewayIntentBits.GuildInvites,
        ],
        partials: [
            Partials.Message,
            Partials.Channel,
            Partials.GuildMember,
            Partials.Reaction,
        ],
    });
    await client.login(token);
    // Wait for client to be ready
    await new Promise((resolve) => {
        if (client.isReady()) {
            resolve();
        }
        else {
            client.once('ready', () => resolve());
        }
    });
    return client;
}
/**
 * Get the Discord client instance
 */
export function getClient() {
    if (!client) {
        throw new Error('Discord client not initialized. Call initializeClient() first.');
    }
    return client;
}
/**
 * Get the configured guild ID
 */
export function getGuildId() {
    if (!guildId) {
        throw new Error('Guild ID not configured. Set DISCORD_GUILD_ID environment variable.');
    }
    return guildId;
}
/**
 * Get the configured guild
 */
export async function getGuild() {
    const guild = getClient().guilds.cache.get(getGuildId());
    if (!guild) {
        throw new Error(`Bot is not in guild ${getGuildId()}`);
    }
    return guild;
}
/**
 * Destroy the Discord client connection
 */
export async function destroyClient() {
    if (client) {
        client.destroy();
        client = null;
    }
    serverCache = null;
}
/**
 * Get channel type as string
 */
function getChannelTypeName(type) {
    switch (type) {
        case ChannelType.GuildText: return 'text';
        case ChannelType.GuildVoice: return 'voice';
        case ChannelType.GuildCategory: return 'category';
        case ChannelType.GuildAnnouncement: return 'announcement';
        case ChannelType.GuildStageVoice: return 'stage';
        case ChannelType.GuildForum: return 'forum';
        default: return 'unknown';
    }
}
/**
 * Refresh the server cache with current data
 * Called on startup and can be called to refresh
 */
export async function refreshServerCache() {
    const guild = await getGuild();
    // Fetch members with retry to handle gateway rate limits (opcode 8)
    // The gateway has a limit of ~5 requests per minute for member chunking
    await withRetry(() => guild.members.fetch(), 3, 'member fetch');
    // Build channel cache
    const channels = [...guild.channels.cache.values()].map(c => {
        const parent = c.parentId ? guild.channels.cache.get(c.parentId) : null;
        return {
            id: c.id,
            name: c.name,
            type: getChannelTypeName(c.type),
            categoryId: c.parentId,
            categoryName: parent?.name ?? null,
        };
    });
    // Build role cache (include @everyone so it can be targeted in permission tools)
    const roles = [...guild.roles.cache.values()]
        .sort((a, b) => b.position - a.position)
        .map(r => ({
        id: r.id,
        name: r.name,
        color: r.hexColor,
        position: r.position,
    }));
    // Build member cache (exclude bots for simpler list)
    const members = [...guild.members.cache.values()]
        .filter(m => !m.user.bot)
        .map(m => ({
        id: m.id,
        username: m.user.username,
        displayName: m.displayName,
        nickname: m.nickname,
    }));
    serverCache = {
        channels,
        roles,
        members,
        lastUpdated: new Date(),
    };
    console.error(`Server cache refreshed: ${channels.length} channels, ${roles.length} roles, ${members.length} members`);
    return serverCache;
}
/**
 * Get the server cache (refreshes if not initialized)
 */
export async function getServerCache() {
    if (!serverCache) {
        return refreshServerCache();
    }
    return serverCache;
}
/**
 * Get a summary of the server for context
 */
export async function getServerSummary() {
    const cache = await getServerCache();
    const guild = await getGuild();
    const textChannels = cache.channels.filter(c => c.type === 'text' || c.type === 'announcement');
    const voiceChannels = cache.channels.filter(c => c.type === 'voice' || c.type === 'stage');
    let summary = `# Discord Server: ${guild.name}\n\n`;
    summary += `## Text Channels (${textChannels.length})\n`;
    for (const ch of textChannels) {
        const category = ch.categoryName ? ` (in ${ch.categoryName})` : '';
        summary += `- #${ch.name}${category}\n`;
    }
    summary += `\n## Voice Channels (${voiceChannels.length})\n`;
    for (const ch of voiceChannels) {
        const category = ch.categoryName ? ` (in ${ch.categoryName})` : '';
        summary += `- 🔊 ${ch.name}${category}\n`;
    }
    summary += `\n## Roles (${cache.roles.length})\n`;
    for (const role of cache.roles.slice(0, 20)) { // Limit to top 20 roles
        summary += `- @${role.name}\n`;
    }
    if (cache.roles.length > 20) {
        summary += `- ... and ${cache.roles.length - 20} more\n`;
    }
    summary += `\n## Members (${cache.members.length} non-bot members)\n`;
    summary += `Use list_members tool to see full member list.\n`;
    return summary;
}
//# sourceMappingURL=discord-client.js.map