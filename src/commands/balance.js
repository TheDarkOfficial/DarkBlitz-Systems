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
    .setName('balance')
    .setDescription('Check your active DarkBlitz wallet cash levels and bank reserves.')
    .addUserOption(option =>
        option.setName('target')
            .setDescription('Select a server member to view their profile ledger.')
            .setRequired(false));

export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId;
    const targetUser = interaction.options.getUser('target') || interaction.user;

    try {
        const { data: guildConfig } = await supabase
            .from('guild_settings')
            .select('banking_currency_symbol')
            .eq('guild_id', guildId)
            .maybeSingle();

        const symbol = guildConfig?.banking_currency_symbol || '\$';
        const wallet = await database.getWallet(targetUser.id);

        const isSelf = targetUser.id === interaction.user.id;
        const title = isSelf ? 'YOUR ACCOUNT LEDGER' : targetUser.username.toUpperCase() + '\'S ACCOUNT LEDGER';

        const balanceText = '### 💵 ' + title + '\n' +
            '* **User:** <@' + targetUser.id + '>\n' +
            '* **Cash Balance:** `' + symbol + Number(wallet.cash).toFixed(2) + '` cash\n' +
            '* **Bank Reserves:** `' + symbol + Number(wallet.bank).toFixed(2) + '` vault\n\n' +
            '*Manage your subscriptions or view complete analytics via your live Web Gateway Dashboard!*';

        return await interaction.editReply({ content: balanceText });
    } catch (error) {
        console.error('❌ Error executing balance command ledger search:', error);
        await interaction.editReply({ content: '❌ An internal cloud database desync blocked your profile balance lookup.' });
    }
}
