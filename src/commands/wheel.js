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
    ? path.join(__dirname, '../../production.env') : path.join(__dirname, '../../config.env');
dotenv.config({ path: envPath });
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

export const data = new SlashCommandBuilder()
    .setName('wheel')
    .setDescription('Wager cash capital to trigger an automated Wheel-Of-Fortune high-tier item draw.')
    .addIntegerOption(o => o.setName('stake').setDescription('Wager payout cost size').setRequired(true).setMinValue(1));

export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId;
    const userId = interaction.user.id;
    const stake = interaction.options.getInteger('stake');

    try {
        const { data: config } = await supabase.from('guild_settings').select('*').eq('guild_id', guildId).maybeSingle();
        const symbol = config?.banking_currency_symbol || '$';
        const profile = await DatabasePool.getOrCreateUser(guildId, userId, interaction.user.username);
        const pockets = Number(profile.cash || 0);

        if (pockets < stake) return await interaction.editReply(`❌ **INSUFFICIENT FUNDS:** You need \`${symbol}${stake}\`.`);

        const luckRoll = Math.random();
        let won = false;
        let itemDrop = 'Empty Blank Slot Node';

        if (luckRoll > 0.65) {
            won = true;
            const rewardPool = new Array('loot_weapon_bundle_m4', 'loot_armor_tier3_kit', 'high_tier_medical_crate');
            itemDrop = rewardPool[Math.floor(Math.random() * rewardPool.length)];
        }

        const netBalance = won ? pockets : (pockets - stake);
        await supabase.from('wallets').update({ cash: netBalance }).eq('guild_id', guildId).eq('user_id', userId);

        if (won && config?.nitrado_token && config?.nitrado_server_id) {
            await RconService.executeConsoleCommand(config.nitrado_token, config.nitrado_server_id, `spawncache_global ${itemDrop} random_sector_grid`);
        }

        return await interaction.editReply({ content: `### 🎰 CASINO: WHEEL PROGRESSION\n* Wager: \`${symbol}${stake}\` cash\n* Settle Result: \`${won ? 'WINNER CORE HIT' : 'LOSS'}\`\n\n🎯 Reward Dispatched: \`${itemDrop}\`\n Balance: \`${symbol}${netBalance.toFixed(2)}\`` });
    } catch (err) { console.error(err); await interaction.editReply('❌ Database Sync Error.'); }
}
