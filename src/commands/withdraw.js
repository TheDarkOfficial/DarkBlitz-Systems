import { SlashCommandBuilder } from 'discord.js';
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
    .setName('withdraw')
    .setDescription('Extract vaulted currency reserves directly back out into your loose wallet cash pockets.')
    .addStringOption(option =>
        option.setName('amount')
            .setDescription('Enter a specific cash amount to extract, or type "all" to dump your whole vault.')
            .setRequired(true)
    );

export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId;
    const userId = interaction.user.id;
    const amountInput = interaction.options.getString('amount').trim().toLowerCase();

    try {
        const { data: guildConfig } = await supabase
            .from('guild_settings')
            .select('banking_currency_symbol')
            .eq('guild_id', guildId)
            .maybeSingle();

        const symbol = guildConfig?.banking_currency_symbol || '\$';

        let { data: wallet } = await supabase
            .from('wallets')
            .select('*')
            .eq('guild_id', guildId)
            .eq('user_id', userId)
            .maybeSingle();

        const currentCash = Number(wallet?.cash || 0);
        const currentBank = Number(wallet?.bank || 0);
        let withdrawAmount = 0;

        if (amountInput === 'all') {
            withdrawAmount = currentBank;
        } else {
            withdrawAmount = parseInt(amountInput, 10);
            if (isNaN(withdrawAmount) || withdrawAmount <= 0) {
                return await interaction.editReply('❌ **Extraction Aborted:** Please input a valid positive whole number or type `all`.');
            }
        }

        if (withdrawAmount <= 0) {
            return await interaction.editReply('❌ **Extraction Aborted:** Your vaulted bank reserves are currently completely empty.');
        }

        if (currentBank < withdrawAmount) {
            return await interaction.editReply('❌ **Vault Deficit Intercept:** You only have ' + symbol + currentBank.toFixed(2) + ' secured inside your bank reserves account.');
        }

        await supabase
            .from('wallets')
            .update({
                cash: currentCash + withdrawAmount,
                bank: currentBank - withdrawAmount,
                last_transaction: new Date().toISOString()
            })
            .eq('guild_id', guildId)
            .eq('user_id', userId);

        return await interaction.editReply('✅ **EXTRACTION COMPLETED:** Successfully extracted **' + symbol + withdrawAmount.toFixed(2) + '** out of your bank reserves directly back into your cash wallet!');
    } catch (e) {
        console.error(e);
        await interaction.editReply('❌ Network Sync Error: Could not process secure bank vault withdrawal transaction.');
    }
}
