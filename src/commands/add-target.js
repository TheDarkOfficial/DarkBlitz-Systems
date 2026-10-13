import { SlashCommandBuilder } from 'discord.js';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { DatabasePool } from '../core/DatabasePool.js';
import RconService from '../core/RconService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = fs.existsSync(path.join(__dirname, '../../production.env'))
    ? path.join(__dirname, '../../production.env')
    : path.join(__dirname, '../../config.env');

dotenv.config({ path: envPath });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

export const data = new SlashCommandBuilder()
    .setName('add-target')
    .setDescription('Authorize an aggressive financial asset liquidation hit on a target player or an entire rival clan.')
    .addSubcommand(subcommand =>
        subcommand.setName('player')
            .setDescription('Place a live assassination bounty contract on an individual player.')
            .addUserOption(option => option.setName('target').setDescription('Select the individual target operator').setRequired(true))
            .addIntegerOption(option => option.setName('value').setDescription('Contract bounty cash pool placement valuation').setRequired(true))
    )
    .addSubcommand(subcommand =>
        subcommand.setName('clan')
            .setDescription('Place an open hit on an entire clan alliance framework.')
            .addStringOption(option => option.setName('tag').setDescription('Enter the exact unique clan tag prefix').setRequired(true))
            .addIntegerOption(option => option.setName('value').setDescription('Contract pool funding placement for each clan member casualty').setRequired(true))
    );
export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId;
    const userId = interaction.user.id;
    const username = interaction.user.username;
    const subcommand = interaction.options.getSubcommand();

    try {
        const { data: guildConfig } = await supabase
            .from('guild_settings')
            .select('banking_currency_symbol, nitrado_token, nitrado_server_id')
            .eq('guild_id', guildId)
            .maybeSingle();

        const symbol = guildConfig?.banking_currency_symbol || '$';
        const nitrado_token = guildConfig?.nitrado_token;
        const nitrado_server_id = guildConfig?.nitrado_server_id;
        const placementValue = interaction.options.getInteger('value');

        if (placementValue <= 0) {
            return await interaction.editReply('❌ **Contract Rejected:** Capital placement must be higher than 0.');
        }

        const profile = await DatabasePool.getOrCreateUser(guildId, userId, username);
        const currentCash = Number(profile.cash || 0);

        if (currentCash < placementValue) {
            return await interaction.editReply('❌ **Deficit Funds Intercept:** You have *' + symbol + currentCash + '* in your pocket cash reserves. You need *' + symbol + placementValue + '* to authorize this contract.');
        }

        await supabase.from('wallets').update({ cash: currentCash - placementValue }).eq('guild_id', guildId).eq('user_id', userId);

        if (subcommand === 'player') {
            const targetUser = interaction.options.getUser('target');
            const targetProfile = await DatabasePool.getOrCreateUser(guildId, targetUser.id, targetUser.username);

            await supabase.from('bounty_contracts').insert([{
                guild_id: guildId, target_id: targetUser.id, contract_pool: placementValue, is_active: true
            }]);

            // Real-Time RCON Alert Ingest Engine Connection
            if (nitrado_token && nitrado_server_id) {
                const rconBroadcastString = `broadcast BOUNTY PLACED: A contract of ${symbol}${placementValue} has been authorized against ${targetProfile.username || targetUser.username}!`;
                await RconService.executeConsoleCommand(nitrado_token, nitrado_server_id, rconBroadcastString);
            }

            const playerResponse = `☠️ **TACTICAL INTEL TRANS-LINK OVERRIDE: ASSASSINATION CONTRACT SIGNED** ☠️
==================================================
👤 **Contract Authorizer:** <@${userId}>
🎯 **Target Assignment:**   <@${targetUser.id}>
💵 **Liquid Asset Pool:**   **${symbol}${placementValue}** cash reward
🛰️ **Status State:**        🚀 \`Live In-Game Network Tracking & RCON Screen Broadcast Active\`
==================================================`;

            return await interaction.editReply({ content: playerResponse });
        }

        if (subcommand === 'clan') {
            const clanTag = interaction.options.getString('tag').toUpperCase().trim();

            await supabase.from('bounty_contracts').insert([{
                guild_id: guildId, target_id: 'CLAN_' + clanTag, contract_pool: placementValue, is_active: true
            }]);

            if (nitrado_token && nitrado_server_id) {
                const rconBroadcastString = `broadcast CLAN WARFARE CONTRACT: Bounty pool of ${symbol}${placementValue} per casualty active on all [${clanTag}] members!`;
                await RconService.executeConsoleCommand(nitrado_token, nitrado_server_id, rconBroadcastString);
            }

            const clanResponse = `⚔️ **TACTICAL INTEL OVERRIDE: CLAN ALLIANCE LIQUIDATION CONTRACT SIGNED** ⚔️
==================================================
👤 **Contract Authorizer:** <@${userId}>
🛡️ **Target Alliance:**     \`[${clanTag}]\` All registered members
💵 **Casualty Payout:**     **${symbol}${placementValue}** per active clan elimination
🛰️ **Status State:**        🚀 \`Live In-Game Network Tracking & RCON Screen Broadcast Active\`
==================================================`;

            return await interaction.editReply({ content: clanResponse });
        }
    } catch (e) {
        console.error(e);
        await interaction.editReply('❌ Network Sync Error: Could not write tracking contract data.');
    }
}
