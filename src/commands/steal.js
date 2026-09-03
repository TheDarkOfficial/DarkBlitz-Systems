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
    .setName('steal')
    .setDescription('Ambush another operator to extract 15% of the liquid cash loose in their pocket.')
    .addUserOption(option => option.setName('target').setDescription('Select the target operator to rob').setRequired(true));

export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId;
    const thiefId = interaction.user.id;
    const targetUser = interaction.options.getUser('target');

    if (thiefId === targetUser.id) {
        return await interaction.editReply('❌ **Mainframe Loop Intercept:** You cannot route a theft protocol onto your own identity profile.');
    }

    try {
        const { data: guildConfig } = await supabase
            .from('guild_settings')
            .select('banking_currency_symbol, banking_theft_cooldown_mins')
            .eq('guild_id', guildId)
            .maybeSingle();

        const symbol = guildConfig?.banking_currency_symbol || '\$';
        const cooldownMins = Number(guildConfig?.banking_theft_cooldown_mins || 15);

        let { data: thiefProfile } = await supabase.from('wallets').select('*').eq('guild_id', guildId).eq('user_id', thiefId).maybeSingle();
        let { data: targetProfile } = await supabase.from('wallets').select('*').eq('guild_id', guildId).eq('user_id', targetUser.id).maybeSingle();

        if (!targetProfile || Number(targetProfile.cash || 0) <= 0) {
            return await interaction.editReply('❌ **Scan Aborted:** Target operator <@' + targetUser.id + '> has zero liquid pocket cash to intercept. All assets vaulted.');
        }

        const now = new Date();

        if (targetProfile.last_transaction) {
            const lastTxTime = new Date(targetProfile.last_transaction);
            const timeDiffMins = (now - lastTxTime) / (1000 * 60);

            if (timeDiffMins < cooldownMins) {
                const minsRemaining = Math.ceil(cooldownMins - timeDiffMins);
                return await interaction.editReply('🚨 **Mainframe Security Lock:** Target operator\'s telemetry stream is currently heavily encrypted due to a recent transaction. Intrusion window opens in `' + minsRemaining + ' minutes`.');
            }
        }

        if (thiefProfile?.last_steal_attempt) {
            const lastAttemptTime = new Date(thiefProfile.last_steal_attempt);
            const thiefDiffMins = (now - lastAttemptTime) / (1000 * 60);

            if (thiefDiffMins < cooldownMins) {
                const minsThiefRemaining = Math.ceil(cooldownMins - thiefDiffMins);
                return await interaction.editReply('❌ **System Frequency Lock:** Your lockpick matrix is recalibrating. Cooldown remaining: `' + minsThiefRemaining + ' minutes`.');
            }
        }

        const targetPockets = Number(targetProfile.cash || 0);
        const stolenAmount = Math.floor(targetPockets * 0.15);

        if (stolenAmount <= 0) {
            return await interaction.editReply('❌ **Scan Aborted:** Target pocket value is too low to split.');
        }

        const thiefOldCash = thiefProfile ? Number(thiefProfile.cash || 0) : 0;

        await supabase.from('wallets').update({
            cash: targetPockets - stolenAmount,
            last_transaction: now.toISOString()
        }).eq('guild_id', guildId).eq('user_id', targetUser.id);

        await supabase.from('wallets').upsert({
            guild_id: guildId,
            user_id: thiefId,
            cash: thiefOldCash + stolenAmount,
            last_steal_attempt: now.toISOString(),
            last_transaction: now.toISOString()
        }, { onConflict: 'guild_id,user_id' });

        // Completely fixed concatenation response layout block to strip out text bugs
        const responseSuccessText = '🚨 **AMBUSH PROTOCOL INTRUSION SUCCESSFUL: POCKET RESECTIONS RESOLVED** 🚨\n' +
            '==================================================\n' +
            '🥷 **Infiltrator:**      <@' + thiefId + '>\n' +
            '👤 **Target Victim:**    <@' + targetUser.id + '>\n' +
            '💰 **Capital Looted:**   **+' + symbol + stolenAmount + '** (15% Pocket Resection)\n' +
            '⚙️ **Network Notice:**   *Both profile logs have been stamped. Theft cooldown arrays active for ' + cooldownMins + ' minutes.*\n' +
            '==================================================';

        return await interaction.editReply({ content: responseSuccessText });
    } catch (e) {
        console.error(e);
        await interaction.editReply('❌ Network Sync Error: Could not route asset interception data.');
    }
}
