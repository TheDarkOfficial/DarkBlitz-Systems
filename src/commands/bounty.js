import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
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
    .setName('bounty')
    .setDescription('Access the Server Bounty Registry Broker to track open liquidation contracts.')
    .addSubcommand(sub => sub.setName('list').setDescription('Display all active contract bounty pools listed on the server.'))
    .addSubcommand(sub => sub.setName('check').setDescription('Scan contract metrics for an individual operator target.')
        .addUserOption(o => o.setName('target').setDescription('Select the target player profile').setRequired(true))
    );
export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId;
    const subcommand = interaction.options.getSubcommand();

    try {
        const { data: guildConfig } = await supabase.from('guild_settings').select('banking_currency_symbol').eq('guild_id', guildId).maybeSingle();
        const symbol = guildConfig?.banking_currency_symbol || '$';

        if (subcommand === 'list') {
            const { data: activeHits } = await supabase.from('bounty_contracts').select('*').eq('guild_id', guildId).eq('is_active', true).order('contract_pool', { ascending: false }).limit(10);

            const listEmbed = new EmbedBuilder().setColor('#e74c3c').setTitle('☠️ OPEN CONTRACT REGISTRY MATRIX ☠️').setDescription('Real-time database index tracking high-value liquidation asset drops.').setTimestamp();

            if (!activeHits || activeHits.length === 0) {
                listEmbed.setDescription('No open assassination targets active inside the mainframe sectors. Grid clear.');
            } else {
                activeHits.forEach((hit, idx) => {
                    const cleanId = hit.target_id.startsWith('CLAN_') ? `Rival Clan Alliance: ${hit.target_id.substring(5)}` : `<@${hit.target_id}>`;
                    listEmbed.addFields({ name: `Contract Slot #${idx + 1}`, value: `🎯 Target: ${cleanId}\n💵 Asset Reward: **${symbol}${hit.contract_pool}** pocket cash`, inline: false });
                });
            }
            return await interaction.editReply({ embeds: [listEmbed] });
        }

        if (subcommand === 'check') {
            const targetUser = interaction.options.getUser('target');
            const { data: exactHit } = await supabase.from('bounty_contracts').select('*').eq('guild_id', guildId).eq('target_id', targetUser.id).eq('is_active', true).maybeSingle();

            if (!exactHit) {
                return await interaction.editReply(`🟢 **Grid Status Clean:** Target <@${targetUser.id}> does not possess an active liquidation contract profile.`);
            }

            return await interaction.editReply({ content: `🚨 **TARGET ACQUIRED:** Target operator <@${exactHit.target_id}> has a live active bounty placement of **\`${symbol}${exactHit.contract_pool}\`** loose cash on their identity sequence footprint! Extract casualty loops immediately to claim funding drops.` });
        }
    } catch (e) {
        console.error(e);
        await interaction.editReply('❌ System Error: Could not query active contract brokers.');
    }
}
