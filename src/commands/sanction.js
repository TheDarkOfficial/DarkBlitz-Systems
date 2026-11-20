import { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import RconService from '../core/RconService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = fs.existsSync(path.join(__dirname, '../../production.env'))
    ? path.join(__dirname, '../../production.env') : path.join(__dirname, '../../config.env');
dotenv.config({ path: envPath });
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

export const data = new SlashCommandBuilder()
    .setName('sanction')
    .setDescription('Access the High-Clearance Moderation Suite.')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(sub => sub.setName('kick').setDescription('Kick deployment.').addStringOption(o => o.setName('gamertag').setRequired(true)).addStringOption(o => o.setName('reason').setRequired(true)))
    .addSubcommand(sub => sub.setName('ban').setDescription('Permanent ban.').addStringOption(o => o.setName('gamertag').setRequired(true)).addStringOption(o => o.setName('reason').setRequired(true)))
    .addSubcommand(sub => sub.setName('warning').setDescription('Issue strike warning.').addStringOption(o => o.setName('gamertag').setRequired(true)).addStringOption(o => o.setName('reason').setRequired(true)))
    .addSubcommand(sub => sub.setName('temporary-mute').setDescription('Mute operator channels.').addStringOption(o => o.setName('gamertag').setRequired(true)).addStringOption(o => o.setName('reason').setRequired(true)))
    .addSubcommand(sub => sub.setName('parole-revocation').setDescription('Revoke communications early waivers.').addStringOption(o => o.setName('gamertag').setRequired(true)).addStringOption(o => o.setName('reason').setRequired(true)))
    .addSubcommand(sub => sub.setName('permit-temporary').setDescription('Provision temporary whitelist access parameters.').addStringOption(o => o.setName('temp-gamertag').setRequired(true)).addIntegerOption(o => o.setName('days-valid').setRequired(true)))
    .addSubcommand(sub => sub.setName('spawn-item').setDescription('Spawn object live into world.').addStringOption(o => o.setName('asset-class').setRequired(true)).addStringOption(o => o.setName('coords').setRequired(true)))
    .addSubcommand(sub => sub.setName('seasonal-wipe').setDescription('Execute an automated server database wipe, resetting combat telemetry statistics while archiving a Champion of the Wipe.'))
    .addSubcommand(sub => sub.setName('force-purge').setDescription('Purge offenders whitelist footprint.').addStringOption(o => o.setName('gamertag').setRequired(true)).addStringOption(o => o.setName('reason').setRequired(true)));
export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId;
    const adminId = interaction.user.id;
    const subcommand = interaction.options.getSubcommand();

    try {
        const { data: guildConfig } = await supabase.from('guild_settings').select('nitrado_token, nitrado_server_id').eq('guild_id', guildId).maybeSingle();

        // ==================== SEASONAL WIPE LEADERBOARD AUTOMATION EXTRACTION ====================
        if (subcommand === 'seasonal-wipe') {
            const { data: topChampNode } = await supabase.from('player_combat_stats').select('user_id, kills').eq('guild_id', guildId).order('kills', { ascending: false }).limit(1).maybeSingle();

            if (topChampNode) {
                await supabase.from('hall_of_fame_champions').insert([{ guild_id: guildId, champion_user_id: topChampNode.user_id, recorded_total_casualties: topChampNode.kills, wipe_session_timestamp: new Date().toISOString() }]);
            }

            await supabase.from('player_combat_stats').delete().eq('guild_id', guildId);

            if (guildConfig?.nitrado_token && guildConfig?.nitrado_server_id) {
                await RconService.executeConsoleCommand(guildConfig.nitrado_token, guildConfig.nitrado_server_id, 'clear_server_save_files_database');
            }

            const wipeNotificationEmbedNode = new EmbedBuilder().setColor('#9b59b6').setTitle('🏆 SEASONAL CLUSTER REBOOT COMPLETED: CHAMPION CROWNED 🏆')
                .setDescription(`👤 **Authorizing Official:** <@${adminId}>\n👑 **Champion of the Wipe:** ${topChampNode ? `<@${topChampNode.user_id}>` : '\`No Traces Recorded\`'}\n🎯 **Wipe Record Casualties:** \`${topChampNode?.kills || 0} PvP Kills Total\`\n\n**Database combat statistics cleared. Historical logs archived successfully to the Hall of Fame channel.**`).setTimestamp();
            return await interaction.editReply({ embeds: [wipeNotificationEmbedNode] });
        }

        const targetGamertag = interaction.options.getString('gamertag')?.trim();
        const enforceReason = interaction.options.getString('reason')?.trim();

        if (subcommand === 'spawn-item') {
            const lootAssetClassName = interaction.options.getString('asset-class').trim();
            const targetVectorCoords = interaction.options.getString('coords').toUpperCase().trim();
            await RconService.executeConsoleCommand(guildConfig.nitrado_token, guildConfig.nitrado_server_id, `spawnitem_global ${lootAssetClassName} ${targetVectorCoords}`);
            return await interaction.editReply({ content: `🚀 **OVER-THE-AIR HARDWARE DISPATCH COMPLETED**` });
        }
        if (subcommand === 'permit-temporary') {
            const tempTag = interaction.options.getString('temp-gamertag').trim();
            const daysLifespan = interaction.options.getInteger('days-valid');
            const futureExpirationCalculatedDate = new Date(Date.now() + daysLifespan * 24 * 60 * 60 * 1000).toISOString();
            await supabase.from('wallets').upsert({ guild_id: guildId, username: tempTag, user_id: `TEMP_${Date.now()}`, temporary_access_expires_at: futureExpirationCalculatedDate }, { onConflict: 'guild_id,username' });
            return await interaction.editReply({ content: `✅ **CONDITIONAL ACCESS GRANTED**` });
        }
        if (subcommand === 'parole-revocation') {
            await supabase.from('wallets').update({ structural_communications_muted_flag: true, early_parole_granted_flag: false }).eq('guild_id', guildId).eq('username', targetGamertag);
            await RconService.executeConsoleCommand(guildConfig.nitrado_token, guildConfig.nitrado_server_id, `mutevoip ${targetGamertag} 1`);
            return await interaction.editReply({ content: `✅ **Parole revoked over RCON channels.**` });
        }
        if (subcommand === 'force-purge') {
            await supabase.from('wallets').delete().eq('guild_id', guildId).eq('username', targetGamertag);
            await RconService.executeConsoleCommand(guildConfig.nitrado_token, guildConfig.nitrado_server_id, `unwhitelist ${targetGamertag}`);
            return await interaction.editReply({ content: `✅ **Profile completely wiped from cloud databases.**` });
        }
        if (subcommand === 'temporary-mute') {
            await supabase.from('wallets').update({ structural_communications_muted_flag: true }).eq('guild_id', guildId).eq('username', targetGamertag);
            await RconService.executeConsoleCommand(guildConfig.nitrado_token, guildConfig.nitrado_server_id, `mutevoip ${targetGamertag} 1`);
            return await interaction.editReply({ content: `✅ **Vocal channel isolation engaged successfully.**` });
        }
        if (subcommand === 'warning') {
            await RconService.executeConsoleCommand(guildConfig.nitrado_token, guildConfig.nitrado_server_id, `broadcast WARNING: Operator ${targetGamertag} issued strike warning!`);
            return await interaction.editReply({ content: `✅ **Warning strike logged natively.**` });
        }
        if (subcommand === 'ban') {
            await supabase.from('wallets').delete().eq('guild_id', guildId).eq('username', targetGamertag);
            await RconService.executeConsoleCommand(guildConfig.nitrado_token, guildConfig.nitrado_server_id, `ban ${targetGamertag} ${enforceReason}`);
        } else if (subcommand === 'kick') {
            await RconService.executeConsoleCommand(guildConfig.nitrado_token, guildConfig.nitrado_server_id, `kick ${targetGamertag} ${enforceReason}`);
        }
        return await interaction.editReply({ content: `✅ **Sanction matrix completed synchronization over-the-air.**` });
    } catch (e) { console.error(e); await interaction.editReply('❌ System Error.'); }
}
