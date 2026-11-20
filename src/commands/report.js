import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = fs.existsSync(path.join(__dirname, '../../production.env'))
    ? path.join(__dirname, '../../production.env') : path.join(__dirname, '../../config.env');
dotenv.config({ path: envPath });
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

export const data = new SlashCommandBuilder()
    .setName('report')
    .setDescription('File an emergency administrative flare alert line directly to server operations moderators.')
    .addStringOption(o => o.setName('dispute').setDescription('State the active rule infraction or exploit incident observed').setRequired(true));

export async function execute(interaction) {
    await interaction.deferReply({ ephemeral: true });
    const guildId = interaction.guildId; const user = interaction.user;
    const reportTextPayload = interaction.options.getString('dispute');

    try {
        const { data: cfg } = await supabase.from('server_configurations').select('channel_killfeed').eq('guild_id', guildId).maybeSingle();
        const staffMonitorChannelInstanceNode = interaction.guild.channels.cache.get(cfg?.channel_killfeed);

        if (staffMonitorChannelInstanceNode) {
            const emergencyFlareEmbedNode = new EmbedBuilder().setColor('#e74c3c').setTitle('🚨 MAIN EMERGENCY REPORT FLARE ACTIVE DETECTED 🚨')
                .setDescription(`👤 **Filing Player User:** <@${user.id}>\n📟 **Operator Tag Prefix:** \`${user.username}\`\n📝 **Report Incident Details:** \`${reportTextPayload}\`\n\n📢 *Attention High Clearance Staff: Emergency flare vector open. Investigate active cells immediately!*`).setTimestamp();

            await staffMonitorChannelInstanceNode.send({ content: `⚠️ **ATTENTION ACTIVE STAFF MEMBERS:** Emergency dispute filed!`, embeds: [emergencyFlareEmbedNode] });
        }
        return await interaction.editReply('✅ **EMERGENCY REPORT ROUTED COMPLETED:** Admin flare deployed successfully. Staff have been pinged inside their hidden tracking channels.');
    } catch (e) { console.error(e); return await interaction.editReply('❌ Flare execution failure.'); }
}
