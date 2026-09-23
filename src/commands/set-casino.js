import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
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
    .setName('set-casino')
    .setDescription('Configure minimum and maximum table wager limits across casino games.')
    .addIntegerOption(option => option.setName('min').setDescription('Minimum allowed wager amount').setRequired(true))
    .addIntegerOption(option => option.setName('max').setDescription('Maximum allowed wager amount').setRequired(true));

export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId;

    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
        return await interaction.editReply('❌ Clearance Error: Only administrators can modify table limits.');
    }

    const min = interaction.options.getInteger('min');
    const max = interaction.options.getInteger('max');

    try {
        const { data: guildConfig } = await supabase
            .from('guild_settings')
            .select('banking_currency_symbol')
            .eq('guild_id', guildId)
            .maybeSingle();

        const symbol = guildConfig?.banking_currency_symbol || '$';

        const { error } = await supabase.from('guild_settings').upsert({
            guild_id: guildId,
            wagerhub_slots_min: min, wagerhub_slots_max: max,
            wagerhub_roulette_min: min, wagerhub_roulette_max: max,
            wagerhub_blackjack_min: min, wagerhub_blackjack_max: max
        }, { onConflict: 'guild_id' });

        if (error) throw error;

        const responseText = '✅ **Casino Mainframe Updated:** All games adjusted to table limits: **Min: ' +
            symbol + min + '** / **Max: ' + symbol + max + '**.';

        return await interaction.editReply({ content: responseText });
    } catch (e) {
        console.error(e);
        await interaction.editReply('❌ Database Error: Failed to synchronize wager parameters.');
    }
}
