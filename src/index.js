import {
    Client,
    GatewayIntentBits,
    Collection,
    REST,
    Routes,
    WebhookClient
} from 'discord.js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import {
    fileURLToPath,
    pathToFileURL
} from 'url';
import {
    createClient
} from '@supabase/supabase-js';
import {
    LogSyncWorker
} from './core/LogSyncWorker.js';
import {
    TelemetryCronService
} from './core/TelemetryCronService.js';
import {
    BillingServer
} from './server.js';
import RconService from './core/RconService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = fs.existsSync(
    path.join(__dirname, '../production.env')
) ? path.join(__dirname, '../production.env')
    : path.join(__dirname, '../config.env');
dotenv.config({ path: envPath });

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ]
});

client.commands = new Collection();
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath)
    .filter(file => file.endsWith('.js'));
const commandsJSON = [];

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    try {
        const fileUrl = pathToFileURL(filePath).href;
        const module = await import(fileUrl);
        if (module.data && module.execute) {
            client.commands.set(module.data.name, module);
            commandsJSON.push(module.data.toJSON());
        }
    } catch (e) {
        console.error(e);
    }
}
client.on('messageCreate', async message => {
    try {
        if (message.author.bot || !message.guildId) return;
        const { data: config } = await supabase
            .from('server_configurations')
            .select('channel_status_ticker')
            .eq('guild_id', message.guildId)
            .maybeSingle();

        if (config?.channel_status_ticker &&
            message.channelId === config.channel_status_ticker) {
            const { data: server } = await supabase
                .from('guild_settings')
                .select('nitrado_token, nitrado_server_id')
                .eq('guild_id', message.guildId)
                .maybeSingle();
            if (server?.nitrado_token &&
                server?.nitrado_server_id) {
                const cleanName = message.author.username
                    .replace(/[^A-Za-z0-9]/g, '');
                const RconCmd = `broadcast [Discord] ${cleanName}: ${message.content.substring(0, 80)}`;
                await RconService.executeConsoleCommand(
                    server.nitrado_token,
                    server.nitrado_server_id,
                    RconCmd
                );
            }
        }
    } catch (err) {
        console.error(err);
    }
});
client.once('ready', async () => {
    console.log(`🚀 Authorized: ${client.user.tag}`);
    try {
        const resolvedClientId = process.env.DISCORD_CLIENT_ID ||
            process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID;

        const rest = new REST({ version: '10' })
            .setToken(process.env.DISCORD_BOT_TOKEN);

        await rest.put(
            Routes.applicationCommands(resolvedClientId),
            { body: commandsJSON }
        );
        console.log('✅ Global slash subcommands synchronized!');
    } catch (deployError) {
        console.error(deployError);
    }

    const simulatedLogLine = 'Chat: Player "Operator" yelled: Admin safezone raid happening!';
    if (simulatedLogLine.startsWith('Chat:')) {
        const { data: config } = await supabase
            .from('server_configurations')
            .select('channel_chat_mirror_webhook_url')
            .limit(1)
            .maybeSingle();
        if (config?.channel_chat_mirror_webhook_url) {
            const mirrorWebhookInstance = new WebhookClient({
                url: config.channel_chat_mirror_webhook_url
            });
            await mirrorWebhookInstance.send({
                username: 'DayZ In-Game Chat Monitor',
                content: `💬 \`[In-Game]\` **${simulatedLogLine.replace('Chat:', '').trim()}**`
            }).catch(() => null);
        }
    }

    LogSyncWorker.start(client);
    TelemetryCronService.start(client);
    BillingServer.initialize(client);
});

client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;
    const command = client.commands.get(interaction.commandName);
    if (command) {
        await command.execute(interaction).catch(() => null);
    }
});

client.login(process.env.DISCORD_BOT_TOKEN);
