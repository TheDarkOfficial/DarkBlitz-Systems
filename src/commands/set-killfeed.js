import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = fs.existsSync(path.join(__dirname, '../../production.env'))
    ? path.join(__dirname, '../../production.env')
    : path.join(__dirname, '../../config.env');

dotenv.config({ path: envPath });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

export const data = new SlashCommandBuilder()
    .setName('set-killfeed')
    .setDescription('Casual configuration tool to bind in-game log ingestion telemetry channels.')
    .addChannelOption(option => option.setName('killfeed').setDescription('Select the target channel for live player eliminations').setRequired(true))
    .addChannelOption(option => option.setName('alerts').setDescription('Select the target channel for safe zone violations').setRequired(true))
    .addChannelOption(option => option.setName('connections').setDescription('Select the target channel for server join/leave logs').setRequired(true));

export async function execute(interaction) {
    await interaction.deferReply();

    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
        return await interaction.editReply('❌ Clearance Error: Only administrators can modify log tracking channels.');
    }

    const killfeedChan = interaction.options.getChannel('killfeed');
    const alertsChan = interaction.options.getChannel('alerts');
    const connectChan = interaction.options.getChannel('connections');
    const guildId = interaction.guildId;

    try {
        const { error } = await supabase.from('server_configurations').upsert({
            guild_id: guildId,
            channel_killfeed: killfeedChan.id,
            channel_alerts: alertsChan.id,
            channel_connection: connectChan.id
        }, { onConflict: 'guild_id' });

        if (error) throw error;

        const responseText = '🛰️ **Telemetry Ingestion Pipelines Online** 🛰️\n' +
            '==================================================\n' +
            '⚔️ **Combat Ingest Feed:**     <#' + killfeedChan.id + '>\n' +
            '🚨 **SafeZone Security Alert:** <#' + alertsChan.id + '>\n' +
            '🚪 **Server Handshake Logs:**   <#' + connectChan.id + '>\n' +
            '==================================================\n' +
            '*Your log syncing loops have synchronized natively with the cloud registers. Data streaming active.*';

        return await interaction.editReply({ content: responseText });
    } catch (e) {
        console.error(e);
        await interaction.editReply('❌ Network Sync Error: Could not save channel routing parameters.');
    }
}
