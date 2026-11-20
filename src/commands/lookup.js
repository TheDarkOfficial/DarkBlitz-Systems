import { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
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
    .setName('lookup')
    .setDescription('Extract a comprehensive intelligence profile card of an operator across server datasets.')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption(o => o.setName('gamertag').setDescription('Specify unique operator gamertag identity').setRequired(true));

export async function execute(interaction) {
    await interaction.deferReply({ ephemeral: true });
    const guildId = interaction.guildId;
    const targetTag = interaction.options.getString('gamertag').trim();

    try {
        const { data: profile } = await supabase.from('wallets').select('*').eq('guild_id', guildId).eq('username', targetTag).maybeSingle();
        if (!profile) return await interaction.editReply('❌ **Profile Footprint Clear:** Specified operator footprint not registered inside active node ledgers.');

        const { data: logs } = await supabase.from('moderation_logs').select('sanction_type, reason').eq('guild_id', guildId).eq('target_identity', targetTag);

        const lookupCardEmbedNode = new EmbedBuilder().setColor('#34495e').setTitle(`🕵️ SERVER ADMINISTRATIVE INTELLIGENCE: FOOTPRINT CARD 🕵️`)
            .setDescription(`Scraping active ledger traces for operator: **${targetTag}**`)
            .addFields(
                { name: '🛰️ LINKED HARDWARE FINGERPRINTS', value: `• **Discord Account:** <@${profile.user_id}>\n• **Steam Token Code:** \`${profile.linked_steam_id || 'N/A'}\`\n• **Xbox GUID Token:**  \`${profile.linked_xbox_id || 'N/A'}\`` },
                { name: '🚨 CRITICAL COMPLIANCE RECORDS', value: `• **Total Infractions logged:** \`${logs ? logs.length : 0} Actions filed\`\n• **Communications Jail Status:** \`${profile.structural_communications_muted_flag ? '🔴 SILENCED' : '🟢 VERIFIED CLEAN'}\`` },
                { name: '📍 RECENT VECTOR STEPS MAP', value: `• **Pinned Checkpoint Coords:** \`${profile.targeted_checkpoint_coords || 'No active pin'}\`\n• **Last Tracking Log Matrix:** \`(${profile.last_known_vector_coords || 'N/A'})\`` }
            ).setTimestamp();

        return await interaction.editReply({ embeds: [lookupCardEmbedNode] });
    } catch (e) { console.error(e); return await interaction.editReply('❌ System Lookup Error.'); }
}
