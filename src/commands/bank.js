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
    .setName('bank')
    .setDescription('Manage server banking configurations or modify player wallet balances.')
    .addSubcommand(subcommand =>
        subcommand.setName('set')
            .setDescription('Casual configuration tool to update server banking mechanics.')
            .addStringOption(option => option.setName('symbol').setDescription('The currency symbol (e.g., \$ )').setRequired(true))
            .addIntegerOption(option => option.setName('starting').setDescription('Starting cash amount for new players').setRequired(true))
            .addIntegerOption(option => option.setName('cooldown').setDescription('Theft cooldown protection window in minutes (e.g., 15)').setRequired(false))
    )
    .addSubcommand(subcommand =>
        subcommand.setName('modify')
            .setDescription('Administrative funding tool to add or remove cash from a player’s profile.')
            .addUserOption(option => option.setName('player').setDescription('Select the target server member').setRequired(true))
            .addIntegerOption(option => option.setName('amount').setDescription('The cash value amount to add (use a negative number to subtract)').setRequired(true))
    );

export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId;
    const subcommand = interaction.options.getSubcommand();

    try {
        const { data: guildConfig } = await supabase
            .from('guild_settings')
            .select('banking_currency_symbol')
            .eq('guild_id', guildId)
            .maybeSingle();

        const symbol = guildConfig?.banking_currency_symbol || '\$';

        if (subcommand === 'set') {
            if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
                return await interaction.editReply('❌ Clearance Error: Only administrators can modify bank settings.');
            }

            const inputSymbol = interaction.options.getString('symbol').trim();
            const inputStarting = interaction.options.getInteger('starting');
            const inputCooldown = interaction.options.getInteger('cooldown') || 15;

            const { error } = await supabase.from('guild_settings').upsert({
                guild_id: guildId,
                owner_id: interaction.guild.ownerId,
                banking_currency_symbol: inputSymbol,
                banking_starting_cash: inputStarting,
                banking_theft_cooldown_mins: inputCooldown
            }, { onConflict: 'guild_id' });

            if (error) throw error;

            const responseText = '✅ **Banking Parameters Updated:** Active currency symbol locked to `' + inputSymbol +
                '`, starting capital baseline set to **' + inputSymbol + inputStarting +
                '**, and theft lock protection window configured to **' + inputCooldown + ' minutes**!';

            return await interaction.editReply({ content: responseText });
        }

        if (subcommand === 'modify') {
            if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
                return await interaction.editReply('❌ Clearance Error: Only administrators can modify player balances.');
            }

            const targetUser = interaction.options.getUser('player');
            const targetAmount = interaction.options.getInteger('amount');

            let { data: profile } = await supabase
                .from('wallets')
                .select('*')
                .eq('guild_id', guildId)
                .eq('user_id', targetUser.id)
                .maybeSingle();

            if (!profile) {
                const { data: newProfile } = await supabase
                    .from('wallets')
                    .insert([{ guild_id: guildId, user_id: targetUser.id, cash: 500, bank: 0 }])
                    .select().single();
                profile = newProfile;
            }

            const oldCash = Number(profile.cash || 0);
            const newCash = oldCash + targetAmount;

            const { error: updateError } = await supabase
                .from('wallets')
                .update({ cash: newCash, last_transaction: new Date().toISOString() })
                .eq('guild_id', guildId)
                .eq('user_id', targetUser.id);

            if (updateError) throw updateError;

            const directionLabel = targetAmount >= 0 ? 'Deposited' : 'Extracted';
            const cleanDelta = Math.abs(targetAmount);

            const messageText = '💵 **Financial Ledger Transaction Logged** 💵\n' +
                '==================================================\n' +
                '👤 **Target Account:**   <@' + targetUser.id + '>\n' +
                '⚙️ **Action Route:**      `' + directionLabel + '`\n' +
                '💰 **Delta Amount:**     **' + symbol + cleanDelta + '**\n' +
                '📈 **Updated Balance:**  **' + symbol + newCash + '**\n' +
                '==================================================';

            return await interaction.editReply({ content: messageText });
        }
    } catch (e) {
        console.error(e);
        await interaction.editReply('❌ Network Sync Error: Could not process database banking updates.');
    }
}
