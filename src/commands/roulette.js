import { SlashCommandBuilder } from 'discord.js';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { DatabasePool } from '../core/DatabasePool.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = fs.existsSync(path.join(__dirname, '../../production.env'))
    ? path.join(__dirname, '../../production.env')
    : path.join(__dirname, '../../config.env');

dotenv.config({ path: envPath });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

export const data = new SlashCommandBuilder()
    .setName('roulette')
    .setDescription('Wager pocket reserves across secure multi-bet sector grids.')
    .addIntegerOption(option => option.setName('bet').setDescription('Specify cash wager capitalization amount').setRequired(true))
    .addStringOption(option =>
        option.setName('condition')
            .setDescription('Select target split bet quadrant alignment condition')
            .setRequired(true)
            .addChoices(
                { name: 'Red Quadrant Numbers (2x Payout)', value: 'red' },
                { name: 'Black Quadrant Numbers (2x Payout)', value: 'black' },
                { name: 'Even Coordinate Nodes (2x Payout)', value: 'even' },
                { name: 'Odd Coordinate Nodes (2x Payout)', value: 'odd' }
            ));
export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId;
    const userId = interaction.user.id;
    const betAmount = interaction.options.getInteger('bet');
    const condition = interaction.options.getString('condition');

    try {
        const { data: config } = await supabase.from('guild_settings').select('*').eq('guild_id', guildId).maybeSingle();
        const minWager = Number(config?.wagerhub_slots_min || 10);
        const maxWager = Number(config?.wagerhub_slots_max || 1000);
        const symbol = config?.banking_currency_symbol || '$';
        let progressiveJackpot = Number(config?.casino_progressive_jackpot_pool || 2500);

        if (betAmount < minWager || betAmount > maxWager) {
            return await interaction.editReply({ content: `❌ **Table Limit Intercept:** Wager bounds outside active protocol configurations. Allowed: **${symbol}${minWager}** to **${symbol}${maxWager}**.` });
        }

        const profile = await DatabasePool.getOrCreateUser(guildId, userId, interaction.user.username);
        const currentPocketCash = Number(profile.cash || 0);

        if (currentPocketCash < betAmount) {
            return await interaction.editReply({ content: `❌ **INSUFFICIENT FUNDS:** You only have \`${symbol}${currentPocketCash.toFixed(2)}\` cash in your pocket to wager.` });
        }

        const rolledNumber = Math.floor(Math.random() * 37);
        const redNumbersArray = new Array(1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36);
        const isRed = redNumbersArray.includes(rolledNumber);
        const isGreen = rolledNumber === 0;
        const rolledColor = isGreen ? 'GREEN' : isRed ? 'RED' : 'BLACK';

        let playerWonCondition = false;

        if (condition === 'red' && rolledColor === 'RED') playerWonCondition = true;
        if (condition === 'black' && rolledColor === 'BLACK') playerWonCondition = true;
        if (condition === 'even' && rolledNumber !== 0 && rolledNumber % 2 === 0) playerWonCondition = true;
        if (condition === 'odd' && rolledNumber % 2 !== 0) playerWonCondition = true;

        let totalDeltaPayout = 0;
        let outcomeMessage = '';

        if (playerWonCondition) {
            totalDeltaPayout = betAmount * 2;
            outcomeMessage = `🎯 **TABLE MULTIPLIER SYNCED:** The ball settled on **${rolledColor} ${rolledNumber}**. Your tracking condition hit successfully!`;
        } else {
            outcomeMessage = `🔴 **HOUSE SECURED SECTOR:** The ball settled on **${rolledColor} ${rolledNumber}**. Your prediction tracking coordinates failed to align.`;
            progressiveJackpot += Math.floor(betAmount * 0.05);
        }

        if (betAmount >= (maxWager * 0.75)) {
            const { data: serverConf } = await supabase.from('server_configurations').select('channel_alerts').eq('guild_id', guildId).maybeSingle();
            if (serverConf?.channel_alerts) {
                const alertsChannel = interaction.client.channels.cache.get(serverConf.channel_alerts);
                if (alertsChannel) {
                    const highRollerEmbed = new EmbedBuilder()
                        .setColor('#e74c3c')
                        .setTitle('🚨 🔥 CYBER-CASINO HIGH-ROLLER NOTICE 🔥 🚨')
                        .setDescription(`⚠️ **MASSIVE STAKES RECORDED ON THE ROULETTE TABLE PERIMETER** ⚠️\n\n` +
                            `👤 **Operator Footprint:** <@${userId}>\n` +
                            `💵 **Wagered Stakes:**      **\`${symbol}${betAmount}\`** (Threshold peak limit hit)\n` +
                            `📊 **Spin Output Result:**  \`[ Settle Node: ${rolledColor} ${rolledNumber} ]\`\n` +
                            `🛰️ **Status Outcome:**      ${playerWonCondition ? '🟢 `OPERATOR CLEARED THE TABLE`' : '🔴 `HOUSE RECLAIMED CAPITAL ASSETS`'}`)
                        .setTimestamp();
                    await alertsChannel.send({ embeds: [highRollerEmbed] }).catch(() => null);
                }
            }
        }

        const finalCashBalance = (currentPocketCash - betAmount) + totalDeltaPayout;

        await supabase.from('wallets').update({ cash: finalCashBalance, last_transaction: new Date().toISOString() }).eq('guild_id', guildId).eq('user_id', userId);
        await supabase.from('guild_settings').update({ casino_progressive_jackpot_pool: progressiveJackpot }).eq('guild_id', guildId);

        const rouletteCardText = `### 🎯 DARKBLITZ ARCH-ROULETTE WHEEL MATRIX MODULE
* **Operator Account:** <@${userId}>
* **Wagered Stakes:**   \`${symbol}${betAmount.toFixed(2)}\` cash
* **Target Alignment:**  \`Condition Selected: ${condition.toUpperCase()}\`
* **Treasury Jackpot:**  \`${symbol}${progressiveJackpot}\` progressive reserves

**Reel Spin Trajectory Result:**
\`[ Wheel Output Node: ${rolledColor} ${rolledNumber} ]\`

${outcomeMessage}

* **Payout Delta Issued:** \`${playerWonCondition ? '+' : '-'}${symbol}${playerWonCondition ? totalDeltaPayout : betAmount}\`
* **Your New Pocket Balance:** \`${symbol}${finalCashBalance.toFixed(2)}\` pocket cash`;

        return await interaction.editReply({ content: rouletteCardText });

    } catch (err) {
        console.error('❌ Error executing casino roulette module loop:', err);
        await interaction.editReply({ content: '❌ An internal database routing failure blocked your roulette wheel spin sequence.' });
    }
}
