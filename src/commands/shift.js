import {
    SlashCommandBuilder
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
import {
    DatabasePool
} from '../core/DatabasePool.js';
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
    .setName('shift')
    .setDescription(
        'Clock in and complete an automated ' +
        'tactical work shift to earn cash.'
    );
export async function execute(interaction) {
    await interaction.deferReply();

    const guildId = interaction.guildId;
    const userId = interaction.user.id;
    const username = interaction.user.username;

    const SUCCESS_RATE = 0.80;
    try {
        const { data: guildConfig } = await supabase
            .from('guild_settings')
            .select('banking_currency_symbol')
            .eq('guild_id', guildId)
            .maybeSingle();

        const symbol =
            guildConfig?.banking_currency_symbol || '$';
        const profile = await DatabasePool
            .getOrCreateUser(guildId, userId, username);
        const currentRank = await DatabasePool
            .synchronizeUserRank(
                guildId,
                interaction.member
            );

        let minPayout = 10;
        let maxPayout = 35;
        if (currentRank === 'VIP') {
            maxPayout = Math.floor(maxPayout * 1.5);
        }
        if (currentRank === 'Subscriber') {
            maxPayout = maxPayout * 2;
        }
        if (['Staff', 'Moderator', 'Admin', 'Owner']
            .includes(currentRank)) {
            maxPayout = maxPayout * 3;
        }
        const isSuccess = Math.random() < SUCCESS_RATE;

        if (isSuccess) {
            const earnedCash = Math.floor(
                Math.random() * (maxPayout - minPayout + 1)
            ) + minPayout;
            const newBalance =
                Number(profile.cash || 0) + earnedCash;

            await supabase
                .from('wallets')
                .update({ cash: newBalance })
                .eq('guild_id', guildId)
                .eq('user_id', userId);
            const operations = [
                'scavenged an abandoned airstrip grid for high-tier military gear components',
                'contracted out as a defensive escort for an industrial supply vehicle caravan',
                'overhauled an active baseline shortwave radio transmission antenna array',
                'hunted deer game across the wilderness terrain and traded the dried pelt bundles'
            ];
            const randomOp = operations[
                Math.floor(Math.random() * operations.length)
                ];
            const shiftLogText =
                '🛠️ **Server Banking: Shift Assignment Log** 🛠️\n' +
                '==================================\n' +
                '👤 **Operator:** ' + username + ' ` Rank: ' + currentRank + ' ` \n' +
                '📋 **Activity:** You ' + randomOp + '.\n' +
                '----------------------------------\n' +
                '💰 **Payroll Issued:** **+' + symbol + earnedCash + '** credited.\n' +
                '💵 **Updated Wallet Cash:** **+' + symbol + newBalance + '** \n' +
                '==================================';

            return await interaction.editReply({
                content: shiftLogText
            });
        } else {
            return await interaction.editReply({
                content: '❌ **Operation Failed!** ❌\n' +
                    'Oof, your scavenging squad ran directly into a dense pack of infected hostiles near the municipal zones. You had to discard your primary harvesting equipment tools to break contact safely and earned zero cash on this cycle.'
            });
        }

    } catch (error) {
        console.error('Error running Server Banking shift command:', error);
        await interaction.editReply(
            '❌ A database system error occurred while ' +
            'attempting to process your shift payroll ledger entry.'
        );
    }
}
