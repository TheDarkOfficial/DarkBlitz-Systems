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
    ? path.join(__dirname, '../../production.env') : path.join(__dirname, '../../config.env');
dotenv.config({ path: envPath });
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

export const data = new SlashCommandBuilder()
    .setName('slots')
    .setDescription('Spin the high-yield slot reels grid to align matching cyber multipliers and progressive jackpots.')
    .addSubcommand(sub => sub.setName('spin')
        .setDescription('Execute a standard individual single slot reel roll.')
        .addIntegerOption(o => o.setName('bet').setDescription('Amount of cash to wager on this slot spin.').setRequired(true)))
    .addSubcommand(sub => sub.setName('hyper-spin')
        .setDescription('Execute an automated high-velocity macro loop placing 5 consecutive wagers back-to-back.')
        .addIntegerOption(o => o.setName('bet-per-line').setDescription('Wager amount per slot draw line.').setRequired(true)))
    .addSubcommand(sub => sub.setName('mega-jackpot')
        .setDescription('Enter the high-tier casino tier reel layer for massive variable premium cash payouts.')
        .addIntegerOption(o => o.setName('premium-bet').setDescription('Specify high stakes wager size ($500 minimum)').setRequired(true).setMinValue(500)));
export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId;
    const userId = interaction.user.id;
    const subcommand = interaction.options.getSubcommand();

    try {
        const { data: config } = await supabase.from('guild_settings').select('*').eq('guild_id', guildId).maybeSingle();
        const minWager = Number(config?.wagerhub_slots_min || 10);
        const maxWager = Number(config?.wagerhub_slots_max || 1000);
        const symbol = config?.banking_currency_symbol || '$';
        let progressiveJackpot = Number(config?.casino_progressive_jackpot_pool || 2500);

        const individualLineBet = subcommand === 'mega-jackpot'
            ? interaction.options.getInteger('premium-bet')
            : subcommand === 'hyper-spin' ? interaction.options.getInteger('bet-per-line') : interaction.options.getInteger('bet');

        const totalWagerCycles = subcommand === 'hyper-spin' ? 5 : 1;
        const absoluteCompoundedWager = individualLineBet * totalWagerCycles;

        if (subcommand !== 'mega-jackpot' && (individualLineBet < minWager || individualLineBet > maxWager)) {
            return await interaction.editReply({ content: `❌ **Table Limit Intercept:** Allowed wager limits: **${symbol}${minWager}** to **${symbol}${maxWager}** per line.` });
        }

        const profile = await DatabasePool.getOrCreateUser(guildId, userId, interaction.user.username);
        let currentCash = Number(profile.cash || 0);

        if (currentCash < absoluteCompoundedWager) {
            return await interaction.editReply({ content: `❌ **INSUFFICIENT FUNDS:** Compiling this ${subcommand.toUpperCase()} matrix requires \`${symbol}${absoluteCompoundedWager.toFixed(2)}\` pockets cash.` });
        }

        let accumulatedWinnings = 0; let structuralMatchesCount = 0; let loopDisplayString = '';
        const emojis = ['💎', '🎰', '🪙', '💀', '🔥', '🔮'];

        for (let i = 0; i < totalWagerCycles; i++) {
            const reel1 = emojis[Math.floor(Math.random() * emojis.length)];
            const reel2 = emojis[Math.floor(Math.random() * emojis.length)];
            const reel3 = emojis[Math.floor(Math.random() * emojis.length)];

            let multiplier = 0; let hitJackpot = false;

            if (reel1 === reel2 && reel2 === reel3) {
                structuralMatchesCount++;
                if (reel1 === '💎') hitJackpot = true;
                else multiplier = subcommand === 'mega-jackpot' ? 6 : 3; // 6x Double tier match for premium layer spins
            } else if (reel1 === reel2 || reel2 === reel3 || reel1 === reel3) {
                multiplier = subcommand === 'mega-jackpot' ? 2.5 : 1.5; // Upgraded minor payouts index
            }

            let linePayout = 0;
            if (hitJackpot) {
                linePayout = subcommand === 'mega-jackpot' ? (progressiveJackpot * 2) : progressiveJackpot;
                progressiveJackpot = 1000;
            } else if (multiplier > 0) {
                linePayout = Math.floor(individualLineBet * multiplier);
            } else {
                progressiveJackpot += Math.floor(individualLineBet * 0.05);
            }

            accumulatedWinnings += linePayout;
            if (subcommand === 'hyper-spin') {
                loopDisplayString += `\`Line #${i + 1}: [ ${reel1} | ${reel2} | ${reel3} ]\` -> ${linePayout > 0 ? `🟢 Win +${symbol}${linePayout}` : '🔴 House Wins'}\n`;
            } else {
                loopDisplayString = `\`[ ${reel1} | ${reel2} | ${reel3} ]\`\n\n` +
                    (hitJackpot ? '🚀 👑 **GRAND PROGRESSIVE JACKPOT BLOCK SYNCED!!** 👑 🚀' : multiplier > 0 ? '🎉 **JACKPOT VICTORY!** Premium layer match synced!' : '💀 **HOUSE WINS:** Failed to match any nodes.');
            }
        }

        const finalCash = (currentCash - absoluteCompoundedWager) + accumulatedWinnings;
        await supabase.from('wallets').update({ cash: finalCash, last_transaction: new Date().toISOString() }).eq('guild_id', guildId).eq('user_id', userId);
        await supabase.from('guild_settings').update({ casino_progressive_jackpot_pool: progressiveJackpot }).eq('guild_id', guildId);

        const headingLabel = subcommand.toUpperCase();
        const slotsText = `### 🎰 DARKBLITZ PRO-SERIES CYBER REELS [${headingLabel}]\n` +
            `* **User Account:** <@${userId}>\n* **Total Combined Stakes:** \`${symbol}${absoluteCompoundedWager.toFixed(2)}\` cash\n* **Current Treasury Progressive Jackpot:** \`${symbol}${progressiveJackpot}\` pool\n\n${loopDisplayString}\n\n` +
            `* **Payout Delta Issued:** \`${accumulatedWinnings >= absoluteCompoundedWager ? '+' : '-'}${symbol}${Math.abs(accumulatedWinnings - absoluteCompoundedWager).toFixed(2)}\` \n* **Your New Pocket Balance:** \`${symbol}${finalCash.toFixed(2)}\` cash`;

        return await interaction.editReply({ content: slotsText });
    } catch (error) {
        console.error('❌ Error executing casino slots loop:', error);
        await interaction.editReply({ content: '❌ An internal database routing failure blocked your slot array spin.' });
    }
}
