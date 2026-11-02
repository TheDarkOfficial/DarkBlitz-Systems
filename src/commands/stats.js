import {
    SlashCommandBuilder,
    EmbedBuilder
} from 'discord.js';
import {
    createClient
} from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import {
    fileURLToPath
} from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = fs.existsSync(
    path.join(__dirname, '../../production.env')
) ? path.join(__dirname, '../../production.env')
    : path.join(__dirname, '../../config.env');

dotenv.config({ path: envPath });
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

export const data = new SlashCommandBuilder()
    .setName('stats')
    .setDescription('Query survival profile scorecards.')
    .addUserOption(option =>
        option
            .setName('target')
            .setDescription('Select player node target.')
            .setRequired(false)
    );

export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId;

    const targetUser = interaction.options.getUser('target') || interaction.user;
    const userId = targetUser.id;

    try {
        const { data: config } = await supabase
            .from('guild_settings')
            .select('banking_currency_symbol')
            .eq('guild_id', guildId)
            .maybeSingle();
        const symbol = config?.banking_currency_symbol || '$';

        const { data: wallet } = await supabase
            .from('wallets')
            .select('username, cash, bank')
            .eq('guild_id', guildId)
            .eq('user_id', userId)
            .maybeSingle();

        if (!wallet) {
            return await interaction.editReply(
                '❌ **Error:** Profile footprint missing. ' +
                'Run `/register link` first.'
            );
        }

        const { data: combat } = await supabase
            .from('player_combat_stats')
            .select('*')
            .eq('guild_id', guildId)
            .eq('user_id', userId)
            .maybeSingle();

        const { data: faction } = await supabase
            .from('faction_registries')
            .select('faction_tag, faction_name')
            .eq('guild_id', guildId)
            .or(`leader_id.eq.${userId},member_ids.cs.{${userId}}`)
            .maybeSingle();

        const { count: rankPos } = await supabase
            .from('player_combat_stats')
            .select('*', { count: 'exact', head: true })
            .eq('guild_id', guildId)
            .gt('kills', combat?.kills || 0);

        const k = Number(combat?.kills || 0);
        const d = Number(combat?.deaths || 0);
        const hs = Number(combat?.total_headshots || 0);

        const calcKd = (k / (d === 0 ? 1 : d)).toFixed(2);
        const hsAcc = k > 0 ? ((hs / k) * 100).toFixed(1) : '0.0';
        const avgDst = k > 0 ? Math.floor(
            Number(combat?.total_kill_distance_sum || 0) / k
        ) : 0;

        const formatTime = (mins) => {
            const h = Math.floor(mins / 60);
            const m = mins % 60;
            return `${h}h ${m}m`;
        };

        const resolvedDisplayName = (interaction.options.getMember('target') || interaction.member)?.displayName || targetUser.username;

        // Blends system identity branding with live player nickname resolution perfectly
        const statsEmbed = new EmbedBuilder()
            .setColor('#1abc9c')
            .setTitle(`🪪 Veteran Survival System | ${resolvedDisplayName.toUpperCase()} 🪪`)
            .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
            .setDescription(`*Ecosystem logs synchronization trail mapping global player statistics.*`)
            .addFields(
                { name: '⚔️ COMBAT METRICS (The Kill & Skill Grid)', value: `• **PVP Kills:** \`${k}\` | **PVP Deaths:** \`${d}\` \n• **K/D Ratio:** \`${calcKd}\`\n• **Total Headshots:** \`${hs}\` (\`${hsAcc}%\` Acc)\n• **Longest Kill Shot:** \`${Number(combat?.longest_kill_meters || 0)} Meters\`` },
                { name: '🪵 SURVIVAL & PVE METRICS (The Endurance Tracker)', value: `• **Current Life Time:** \`${formatTime(combat?.current_lifetime_minutes || 0)}\`\n• **Longest Lifetime:** \`${formatTime(combat?.longest_lifetime_minutes || 0)}\`\n• **Total Playtime:** \`${formatTime(combat?.total_playtime_minutes || 0)}\`\n• **Infected Kills:** \`${Number(combat?.zombie_kills || 0)}\` | **Suicides:** \`${Number(combat?.environmental_suicides_count || 0)}\`` },
                { name: '🗃️ EQUIPMENT & PLAYSTYLE ANALYTICS', value: `• **Favorite Weapon:** \`${combat?.favorite_weapon || 'None'}\`\n• **Avg Engagement Distance:** \`${avgDst} Meters\`\n• **Bounties Collected:** \`${Number(combat?.bounties_collected || 0)}\` Open Contracts\n• **Active Faction Grid:** ${faction ? `\`[${faction.faction_tag}] ${faction.faction_name}\`` : '\`No Registered Clan\`'}` },
                { name: '🪙 ECONOMY & GLOBAL SERVER RANKING', value: `• **Person Wallet:** \`${symbol}${Number(wallet.cash).toLocaleString()}\` cash\n• **Secure Banking:** \`${symbol}${Number(wallet.bank).toLocaleString()}\` vault\n• **Server Ladder Rank:** **#${(rankPos || 0) + 1}** inside active network**` }
            )
            .setFooter({ text: 'DarkBlitz Tactical Ecosystem Platform Grid • 100% Completed' })
            .setTimestamp();

        return await interaction.editReply({
            embeds: [statsEmbed]
        });
    } catch (err) {
        console.error(err);
        await interaction.editReply(
            '❌ Profile card query failure.'
        );
    }
}
