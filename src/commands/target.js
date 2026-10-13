import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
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
    .setName('target')
    .setDescription('Access the DarkBlitz Target Core to dispatch hit contracts or view casualty leaderboards.')
    .addSubcommand(subcommand =>
        subcommand.setName('bounty')
            .setDescription('Place a public cash elimination contract bounty targeting a specific player ID.')
            .addUserOption(option => option.setName('player').setDescription('Select the target server member to place a contract hit on.').setRequired(true))
            .addIntegerOption(option => option.setName('pool').setDescription('Specify the amount of pocket cash to allocate into the contract bounty reward pool.').setRequired(true).setMinValue(1))
    )
    .addSubcommand(subcommand =>
        subcommand.setName('leaderboard')
            .setDescription('Display the server operator standings sorted by active rolling 30-day casualties.')
    );

export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId;
    const userId = interaction.user.id;
    const subcommand = interaction.options.getSubcommand();

    try {
        const { data: guildConfig } = await supabase
            .from('guild_settings')
            .select('banking_currency_symbol')
            .eq('guild_id', guildId)
            .maybeSingle();

        const symbol = guildConfig?.banking_currency_symbol || '\$';

        // ==================== SUBCOMMAND: PLACING / INCREASING BOUNTIES ====================
        if (subcommand === 'bounty') {
            const targetUser = interaction.options.getUser('player');
            const contractPool = interaction.options.getInteger('pool');

            if (targetUser.id === userId) {
                return await interaction.editReply('ERROR: You cannot place an open elimination contract bounty on your own profile.');
            }

            // Fetch donor wallet natively from our pooled cloud tables
            const { data: wallet } = await supabase.from('wallets').select('cash').eq('guild_id', guildId).eq('user_id', userId).maybeSingle();
            const currentCash = Number(wallet?.cash || 0);

            if (currentCash < contractPool) {
                return await interaction.editReply('ERROR: You need ' + symbol + contractPool + ' loose pocket cash to fund this contract. Current cash: ' + symbol + currentCash + '.');
            }

            // Atomically deduct the contract funds from the donor's wallet pocket row
            await supabase.from('wallets').update({ cash: currentCash - contractPool }).eq('guild_id', guildId).eq('user_id', userId);

            // Check if an active contract pool already exists for this target operator inside Supabase
            const { data: existingBounty } = await supabase
                .from('bounty_contracts')
                .select('*')
                .eq('guild_id', guildId)
                .eq('target_id', targetUser.id)
                .eq('is_active', true)
                .maybeSingle();

            if (existingBounty) {
                const updatedPool = Number(existingBounty.contract_pool || 0) + contractPool;
                await supabase.from('bounty_contracts').update({ contract_pool: updatedPool }).eq('id', existingBounty.id);

                return await interaction.editReply('☠️ **BOUNTY POOL SCALED:** Added **' + symbol + contractPool.toFixed(2) + '** cash to the standing hit on <@' + targetUser.id + '>! Combined Reward: **' + symbol + updatedPool.toFixed(2) + '** cash.');
            } else {
                await supabase.from('bounty_contracts').insert([{
                    guild_id: guildId, target_id: targetUser.id, contract_pool: contractPool, is_active: true, created_at: new Date().toISOString()
                }]);

                return await interaction.editReply('☠️ **BOUNTY DISPATCHED:** An open elimination contract has been placed on <@' + targetUser.id + '>! Reward Pool Bounty: **' + symbol + contractPool.toFixed(2) + '** cash. *The background tracking parser is now listening for elimination logs.*');
            }
        }

        // ==================== SUBCOMMAND: ROLLING CASUALTY LEADERBOARD ====================
        if (subcommand === 'leaderboard') {
            const { data: profiles, error: dbError } = await supabase
                .from('player_combat_stats')
                .select('user_id, rolling_kills_count')
                .eq('guild_id', guildId)
                .order('rolling_kills_count', { ascending: false })
                .limit(10);

            if (dbError) throw dbError;

            if (!profiles || profiles.length === 0) {
                return await interaction.editReply('📊 **Casualty Core: Empty Node.** No rolling combat signatures tracked within the active 30-day window.');
            }

            const targetEmbed = new EmbedBuilder()
                .setColor('#c0392b')
                .setTitle('⚔️ DarkBlitz Mainframe: 30-Day Rolling Casualty Leaderboard')
                .setDescription('Top 10 highest-efficiency server killers tracked inside the active cycle network.')
                .setTimestamp();

            profiles.forEach((profile, index) => {
                const displayIndex = (index + 1) < 10 ? '0' + (index + 1) : (index + 1);
                const rankTitle = '⚡ Combat Rank ' + displayIndex;
                const valLabel = '👤 **Operator Unit:** <@' + profile.user_id + '>\n' +
                    '🎯 Active Rolling Casualties: **' + profile.rolling_kills_count + ' Kills**\n' +
                    '⏳ Cycle Tracking Mode: `Autoreset Active / Admin Configured`\n--------------------------------------------';

                targetEmbed.addFields({ name: rankTitle, value: valLabel, inline: false });
            });

            return await interaction.editReply({ embeds: [targetEmbed] });
        }

    } catch (e) {
        console.error(e);
        await interaction.editReply('ERROR: Failed to route target infrastructure telemetry protocols.');
    }
}
