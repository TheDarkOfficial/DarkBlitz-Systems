import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'url';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

export const data = new SlashCommandBuilder()
    .setName('set-zone')
    .setDescription('Establish geometric bounding vector zones for game telemetry parsing grids.')
    .addStringOption(option => option.setName('name').setDescription('Name designation (e.g., SafeZone_A)').setRequired(true))
    .addStringOption(option =>
        option.setName('type')
            .setDescription('Zone type parameters')
            .addChoices({ name: 'Safe Zone', value: 'safe' }, { name: 'Combat Zone', value: 'combat' })
            .setRequired(true)
    )
    .addIntegerOption(option => option.setName('radius').setDescription('Bounding vector circle radius parameters').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

export async function execute(interaction) {
    await interaction.deferReply();
    const name = interaction.options.getString('name');
    const type = interaction.options.getString('type');
    const radius = interaction.options.getInteger('radius');

    try {
        const { error } = await supabase
            .from('server_zones')
            .insert([{ zone_name: name, zone_type: type, bounding_radius: radius }]);

        if (error) throw error;

        // Permanent concatenation formatting structure to eliminate template bugs
        const responseSuccessText = '🛡️ **ZONE INITIALIZED:** Secure coordinate boundary vector **' + name +
            '** [' + type.toUpperCase() + '] established at radius `' + radius +
            'm` inside the tracking engine layout matrices!';

        return await interaction.editReply({ content: responseSuccessText });
    } catch (error) {
        console.error('❌ Error injecting coordinate zone maps parameters:', error);

        const responseErrorText = '❌ An internal database routing failure blocked your custom perimeter definition injection.';
        return await interaction.editReply({ content: responseErrorText });
    }
}
