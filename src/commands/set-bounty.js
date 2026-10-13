import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

export const data = new SlashCommandBuilder()
    .setName('set-bounty')
    .setDescription('Configure hunting contract validation floor parameters.')
    .addIntegerOption(option => option.setName('min').setDescription('Minimum allowed cash backing for hit placement').setRequired(true))
    .addIntegerOption(option => option.setName('expiry').setDescription('Contract expiration window hours').setRequired(true));

export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId;

    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
        return await interaction.editReply('❌ Clearance Error: Only administrators can modify contract settings.');
    }

    const min = interaction.options.getInteger('min');
    const expiry = interaction.options.getInteger('expiry');

    try {
        const { data: guildConfig } = await supabase
            .from('guild_settings')
            .select('banking_currency_symbol')
            .eq('guild_id', guildId)
            .maybeSingle();

        const symbol = guildConfig?.banking_currency_symbol || '$';

        const { error } = await supabase.from('guild_settings').upsert({
            guild_id: guildId,
            bountypool_min_contract: min,
            bountypool_expiry_hours: expiry
        }, { onConflict: 'guild_id' });

        if (error) throw error;

        // Permanent concatenation formatting structure to eliminate template bugs
        const responseText = '✅ **Contract Mainframe Updated:** Minimum placement floor set to **' + symbol + min +
            '** with a signature expiration window of **' + expiry + ' hours**.';

        return await interaction.editReply({ content: responseText });
    } catch (e) {
        console.error(e);
        await interaction.editReply('❌ Database Error: Failed to synchronize contract parameters.');
    }
}
