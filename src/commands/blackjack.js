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
    .setName('blackjack')
    .setDescription('Wager pocket reserves at the high-stakes card dealer tables.')
    .addSubcommand(sub => sub.setName('play').setDescription('Place standard hand wagers.').addIntegerOption(o => o.setName('wager').setRequired(true).setMinValue(1)))
    .addSubcommand(sub => sub.setName('double-down').setDescription('Double active stakes mid-deal.'))
    .addSubcommand(sub => sub.setName('insurance').setDescription('Place a protection side-wager mapping against a potential dealer Ace face.').addIntegerOption(o => o.setName('side-bet').setRequired(true)))
    .addSubcommand(sub => sub.setName('high-table').setDescription('Access the elite VIP high-roller blackjack canvas with escalated table limits.')
        .addIntegerOption(o => o.setName('vip-wager').setDescription('Specify your high-tier wager stake size ($2,500 minimum)').setRequired(true).setMinValue(2500)));
export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId;
    const userId = interaction.user.id;
    const subcommand = interaction.options.getSubcommand();

    try {
        const { data: config } = await supabase.from('guild_settings').select('*').eq('guild_id', guildId).maybeSingle();
        const symbol = config?.banking_currency_symbol || '$';
        let jackpot = Number(config?.casino_progressive_jackpot_pool || 2500);

        // Scale standard card payout variables dynamically if the VIP channel handle triggers
        const payoutMultiplier = subcommand === 'high-table' ? 3.0 : Number(config?.blackjack_payout_multiplier_index || 2.0);

        const profile = await DatabasePool.getOrCreateUser(guildId, userId, interaction.user.username);
        let pocketsCash = Number(profile.cash || 0);

        let activeWager = subcommand === 'high-table' ? interaction.options.getInteger('vip-wager') : subcommand === 'insurance' ? interaction.options.getInteger('side-bet') : subcommand === 'double-down' ? 200 : interaction.options.getInteger('wager') || 100;
        if (pocketsCash < activeWager) return await interaction.editReply(`❌ **INSUFFICIENT FUNDS:** Need ${symbol}${activeWager}.`);

        const drawCard = () => Math.floor(2 + Math.random() * 9);
        let p1 = drawCard(); let p2 = drawCard(); let d1 = drawCard(); let d2 = drawCard();
        let totalPlayerValue = p1 + p2; let totalDealerValue = d1 + d2;

        let outcomeText = 'LOSS'; let deltaPayout = 0;

        if (subcommand === 'insurance') {
            const dealerHasAceFaceNode = d1 === 11 || d1 === 10;
            if (dealerHasAceFaceNode && totalDealerValue === 21) { outcomeText = 'INSURANCE WIN'; deltaPayout = activeWager * 2; }
            else { outcomeText = 'INSURANCE LOSS'; jackpot += Math.floor(activeWager * 0.05); }
        } else {
            let won = totalPlayerValue <= 21 && (totalPlayerValue > totalDealerValue || totalDealerValue > 21);
            let tied = totalPlayerValue === totalDealerValue;
            outcomeText = won ? 'WIN' : tied ? 'PUSH' : 'LOSS';
            deltaPayout = won ? (activeWager * payoutMultiplier) : tied ? activeWager : 0;
            if (!won && !tied) jackpot += Math.floor(activeWager * 0.05);
        }

        const netCash = (pocketsCash - activeWager) + deltaPayout;
        await supabase.from('wallets').update({ cash: netCash, last_transaction: new Date().toISOString() }).eq('guild_id', guildId).eq('user_id', userId);
        await supabase.from('guild_settings').update({ casino_progressive_jackpot_pool: jackpot }).eq('guild_id', guildId);

        return await interaction.editReply({ content: `### 🃏 DECK MOVEMENT ACTION: VIP ${subcommand.toUpperCase()} CORE\n* Active VIP Stake: \`${symbol}${activeWager}\` [Multiplier: ${payoutMultiplier}x]\n* Dealer Total: \`[Total: ${totalDealerValue}]\`\n* Your Total:   \`[Total: ${totalPlayerValue}]\`\n\n🛰️ **Game Status Outcome:** \`${outcomeText}\` | Balance: \`${symbol}${netCash.toFixed(2)}\`` });
    } catch (err) { console.error(err); await interaction.editReply('❌ Table Error.'); }
}
