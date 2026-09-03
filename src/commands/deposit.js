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
    .setName('deposit')
    .setDescription('Vault your loose pocket cash safely into your bank reserves account.')
    .addStringOption(option =>
        option.setName('amount')
            .setDescription('Enter a specific cash amount to secure, or type "all" to vault your whole wallet.')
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
        let depositAmount = 0;

        if (amountInput === 'all') {
            depositAmount = currentCash;
        } else {
            depositAmount = parseInt(amountInput, 10);
            if (isNaN(depositAmount) || depositAmount <= 0) {
                return await interaction.editReply('❌ **Transfer Aborted:** Please input a valid positive whole number or type `all`.');
            }
        }

        if (depositAmount <= 0) {
            return await interaction.editReply('❌ **Transfer Aborted:** You have zero loose cash parameters available inside your pocket rows to vault.');
        }

        if (currentCash < depositAmount) {
            return await interaction.editReply('❌ **Deficit Reserves Intercept:** You only have ' + symbol + currentCash.toFixed(2) + ' loose cash inside your wallet pockets.');
        }

        await supabase
            .from('wallets')
            .update({
                cash: currentCash - depositAmount,
                bank: currentBank + depositAmount,
                last_transaction: new Date().toISOString()
            })
            .eq('guild_id', guildId)
            .eq('user_id', userId);

        return await interaction.editReply('✅ **TRANSFER COMPLETED:** Successfully vaulted **' + symbol + depositAmount.toFixed(2) + '** out of your wallet pocket and into your bank reserves!');
    } catch (e) {
        console.error(e);
        await interaction.editReply('❌ Network Sync Error: Could not process secure bank vault deposit transaction.');
    }
}
