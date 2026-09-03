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
    .setName('daily')
    .setDescription('Claim your daily tactical network funding cash allocation with role tier multipliers.');

export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId;
    const userId = interaction.user.id;

    try {
        const { data: guildConfig } = await supabase
            .from('guild_settings')
            .select('banking_currency_symbol, banking_daily_reward, role_vip_id, role_staff_id, role_admin_id')
            .eq('guild_id', guildId)
            .maybeSingle();

        const symbol = guildConfig?.banking_currency_symbol || '\$';
        const baseReward = Number(guildConfig?.banking_daily_reward || 100);

        let multiplier = 1.0;
        let rankLabel = 'Standard Operator';

        if (guildConfig?.role_vip_id && interaction.member.roles.cache.has(guildConfig.role_vip_id)) {
            multiplier = 1.5;
            rankLabel = 'VIP Tier Elite';
        }
        if (guildConfig?.role_staff_id && interaction.member.roles.cache.has(guildConfig.role_staff_id)) {
            multiplier = 2.0;
            rankLabel = 'Staff Operations Overlord';
        }
        if (guildConfig?.role_admin_id && interaction.member.roles.cache.has(guildConfig.role_admin_id)) {
            multiplier = 3.0;
            rankLabel = 'Admin Network Core';
        }

        const finalRewardAmount = Math.floor(baseReward * multiplier);

        let { data: wallet } = await supabase
            .from('wallets')
            .select('*')
            .eq('guild_id', guildId)
            .eq('user_id', userId)
            .maybeSingle();

        if (!wallet) {
            const { data: nW } = await supabase
                .from('wallets')
                .insert([{ guild_id: guildId, user_id: userId, cash: 0, bank: 0 }])
                .select()
                .single();
            wallet = nW;
        }

        const now = new Date();
        if (wallet.last_daily) {
            const lastClaimed = new Date(wallet.last_daily);
            const diffHours = (now - lastClaimed) / (1000 * 60 * 60);

            if (diffHours < 24) {
                const remaining = Math.ceil(24 - diffHours);
                return await interaction.editReply('❌ **Mainframe Frequency Lock:** Cooldown active. Sync reset in `' + remaining + ' hours`.');
            }
        }

        const currentCash = Number(wallet.cash || 0);
        const updatedCash = currentCash + finalRewardAmount;

        await supabase
            .from('wallets')
            .update({ cash: updatedCash, last_daily: now.toISOString(), last_transaction: now.toISOString() })
            .eq('guild_id', guildId)
            .eq('user_id', userId);

        const responseSuccessText = '💵 **Funding Dispatched:** **+' + symbol + finalRewardAmount + '** added loose to pockets!\n' +
            '⚙️ **Privilege Scaling Applied:** `' + rankLabel + ' (' + multiplier.toFixed(1) + 'x Multiplier)`\n' +
            '*Security warning: deposit to vault immediately.*';

        return await interaction.editReply({ content: responseSuccessText });
    } catch (e) {
        console.error(e);
        await interaction.editReply('❌ Network Sync Error: Could not process daily reward payout.');
    }
}
