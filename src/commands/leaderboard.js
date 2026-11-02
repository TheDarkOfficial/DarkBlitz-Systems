import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = fs.existsSync(path.join(__dirname, '../../production.env'))
    ? path.join(__dirname, '../../production.env') : path.join(__dirname, '../../config.env');
dotenv.config({ path: envPath });
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

export const data = new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription('Display server leaderboards.')
    .addSubcommand(sub => sub.setName('economy').setDescription('Display the server operator net worth assets rankings.'));

export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId;

    try {
        const { data: guildConfig } = await supabase.from('guild_settings').select('banking_currency_symbol').eq('guild_id', guildId).maybeSingle();
        const symbol = guildConfig?.banking_currency_symbol || '$';

        const { data: profiles } = await supabase.from('wallets').select('user_id, username, cash, bank').eq('guild_id', guildId).order('cash', { ascending: false }).limit(10);

        const statsEmbed = new EmbedBuilder().setColor('#16a085').setTitle('💰 DarkBlitz Treasury: Financial Net Worth Audit 💰').setTimestamp();

        profiles?.forEach((profile, index) => {
            const totalWorth = Number(profile.cash || 0) + Number(profile.bank || 0);
            statsEmbed.addFields({ name: `⚡ Rank ${index + 1}`, value: `👤 **Operator:** <@${profile.user_id}>\n💵 Pocket: **${symbol}${profile.cash}** | Bank: **${symbol}${profile.bank}**\n📈 **Net Value:** __${symbol}${totalWorth}__` });
        });

        return await interaction.editReply({ embeds: [statsEmbed] });
    } catch (e) { console.error(e); await interaction.editReply('❌ Telemetry Error.'); }
}
