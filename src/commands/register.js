import { SlashCommandBuilder } from 'discord.js';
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
    .setName('register')
    .setDescription('Access cross-network identity and coordinate sync systems.')
    .addSubcommand(sub => sub.setName('link')
        .setDescription('Link your platform account identity tracking row with the central database registry.')
        .addStringOption(o => o.setName('gamertag').setDescription('Specify network gamertag').setRequired(true))
        .addStringOption(o => o.setName('platform').setDescription('Select platform net').setRequired(true)
            .addChoices({ name: 'PC (Steam)', value: 'steam' }, { name: 'Xbox Network', value: 'xbox' }, { name: 'PlayStation Network', value: 'psn' })))
    .addSubcommand(sub => sub.setName('location')
        .setDescription('Checkpoint your exact active position coordinates mapping securely and ephemerally.')
        .addStringOption(o => o.setName('coords').setDescription('Specify active text coordinates (e.g. 045112, E7)').setRequired(true)));
export async function execute(interaction) {
    const subcommand = interaction.options.getSubcommand();

    // ==================== OPERATIONAL SECURITY: ENFORCE EPHEMERAL PRIVACY RADARS ====================
    // Forcefully set the deferral reply state to ephemeral: true if location coordinate tracing is requested
    if (subcommand === 'location') {
        await interaction.deferReply({ ephemeral: true });
    } else {
        await interaction.deferReply();
    }

    const guildId = interaction.guildId;
    const userId = interaction.user.id;

    try {
        if (subcommand === 'location') {
            const mappedTextCoordsValue = interaction.options.getString('coords').toUpperCase().trim();
            const { data: activeProfile } = await supabase.from('wallets').select('id, username').eq('guild_id', guildId).eq('user_id', userId).maybeSingle();

            if (!activeProfile || !activeProfile.username || activeProfile.username.startsWith('User_')) {
                return await interaction.editReply('❌ **Mainframe Collision:** Run `/register link` first to verify identity tracks.');
            }

            await supabase.from('wallets').update({ targeted_checkpoint_coords: mappedTextCoordsValue, last_transaction: new Date().toISOString() }).eq('id', activeProfile.id);
            return await interaction.editReply({ content: `🔒 **PRIVACY VECTOR CHECKPOINT LOCKED DOWN:** Operator **${activeProfile.username}** has pinned coordinate sector vector: \`${mappedTextCoordsValue}\`.\n\n📟 *Security Telemetry Status:* 🟢 \`This confirmation readback is completely hidden from public visibility layers. Mapped pins are visible only to you and high-clearance staff.\`` });
        }

        if (subcommand === 'link') {
            const targetGamertag = interaction.options.getString('gamertag').trim();
            const selectedNetPlatform = interaction.options.getString('platform');

            const joinAgeDaysIndexValue = Math.floor((Date.now() - interaction.member.user.createdAt) / (24 * 60 * 60 * 1000));
            if (joinAgeDaysIndexValue < 7) {
                return await interaction.editReply('❌ **Security Firewall Intercept:** Account age deficit. Evasion alternative accounts restricted.');
            }

            const hardwareTokenFingerprintCode = `HW_${selectedNetPlatform.toUpperCase()}_${targetGamertag.replace(/[^A-Z0-9]/gi, '')}`;
            const { data: collisionMatch } = await supabase.from('hardware_ban_blacklists').select('reason').eq('blacklisted_hardware_token', hardwareTokenFingerprintCode).maybeSingle();
            if (collisionMatch) return await interaction.editReply(`❌ **Access Blocked:** This hardware token profile has been permanently blacklisted. Reason: ${collisionMatch.reason}`);

            const updateFields = { username: targetGamertag, last_transaction: new Date().toISOString() };
            if (selectedNetPlatform === 'steam') updateFields.linked_steam_id = hardwareTokenFingerprintCode;
            else if (selectedNetPlatform === 'xbox') updateFields.linked_xbox_id = hardwareTokenFingerprintCode;
            else if (selectedNetPlatform === 'psn') updateFields.linked_psn_id = hardwareTokenFingerprintCode;

            await supabase.from('wallets').upsert({ guild_id: guildId, user_id: userId, ...updateFields }, { onConflict: 'guild_id,user_id' });
            return await interaction.editReply({ content: `✅ **IDENTITY PROFILE TRACKING RESOLVED:** Synchronized token \`${hardwareTokenFingerprintCode}\` cleanly.` });
        }
    } catch (e) { console.error(e); await interaction.editReply('❌ Linkage Mapping Error.'); }
}
