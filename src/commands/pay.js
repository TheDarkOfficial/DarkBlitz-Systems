import { SlashCommandBuilder } from 'discord.js';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import database from '../database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = fs.existsSync(path.join(__dirname, '../../production.env'))
    ? path.join(__dirname, '../../production.env')
    : path.join(__dirname, '../../config.env');

dotenv.config({ path: envPath });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

export const data = new SlashCommandBuilder()
    .setName('pay')
    .setDescription('Transfer a specified cash value amount directly to another server member.')
    .addUserOption(option => option.setName('recipient').setDescription('Select the player to transfer funds to.').setRequired(true))
    .addIntegerOption(option => option.setName('amount').setDescription('Specify the amount of cash to transfer.').setRequired(true));

export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId;
    const recipient = interaction.options.getUser('recipient');
    const payAmount = interaction.options.getInteger('amount');
    const senderId = interaction.user.id;

    if (recipient.id === senderId) {
        return await interaction.editReply({ content: '❌ **INVALID SELECTION:** You cannot transfer money directly to your own wallet account.' });
    }

    if (payAmount <= 0) {
        return await interaction.editReply({ content: '❌ **INVALID AMOUNT:** The transaction value must be a positive number.' });
    }

    try {
        const { data: guildConfig } = await supabase
            .from('guild_settings')
            .select('banking_currency_symbol')
            .eq('guild_id', guildId)
            .maybeSingle();

        const symbol = guildConfig?.banking_currency_symbol || '\$';

        const senderWallet = await database.getWallet(senderId);
        if (Number(senderWallet.cash) < payAmount) {
            return await interaction.editReply({ content: '❌ **INSUFFICIENT FUNDS:** You only have `' + symbol + Number(senderWallet.cash).toFixed(2) + '` cash available.' });
        }

        await database.updateBalance(senderId, 'cash', -payAmount);
        await database.updateBalance(recipient.id, 'cash', payAmount);

        // Solid string concatenation format to eliminate placeholder syntax errors permanently
        const successMsg = '✅ **TRANSACTION SUCCESSFUL:** Successfully transferred **' + symbol +
            payAmount.toFixed(2) + '** cash directly to <@' + recipient.id + '>\'s wallet!';

        return await interaction.editReply({ content: successMsg });
    } catch (error) {
        console.error('❌ Error executing payment command router:', error);
        await interaction.editReply({ content: '❌ An internal database error blocked your currency transfer processing circuit.' });
    }
}
