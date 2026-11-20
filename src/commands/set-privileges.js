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
    .setName('set-privileges')
    .setDescription('Map community roles to automated multi-tier privilege ranks.')
    .addStringOption(option => option.setName('tier').setDescription('Select system tier').setRequired(true)
        .addChoices({ name: 'VIP', value: 'vip' }, { name: 'Staff', value: 'staff' }, { name: 'Admin', value: 'admin' }))
    .addRoleOption(option => option.setName('role').setDescription('Select the target Discord community role').setRequired(true));

export async function execute(interaction) {
    await interaction.deferReply();
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
        return await interaction.editReply('❌ Clearance Error.');
    }
    const tier = interaction.options.getString('tier');
    const role = interaction.options.getRole('role');
    const fieldMap = tier === 'vip' ? 'role_vip_id' : tier === 'staff' ? 'role_staff_id' : 'role_admin_id';

    try {
        await supabase.from('guild_settings').upsert({ guild_id: interaction.guildId, [fieldMap]: role.id }, { onConflict: 'guild_id' });

        const responseText = '✅ **Privilege Node Synchronized:** Tier **' + tier.toUpperCase() + '** linked to <@&' + role.id + '>.';
        return await interaction.editReply({ content: responseText });
    } catch (e) {
        console.error(e);
        await interaction.editReply('❌ Database Error.');
    }
}
