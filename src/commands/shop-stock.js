import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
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
    .setName('shop-stock')
    .setDescription('Forcefully execute an automated cloud stock availability refresh across active server stores.')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

export async function execute(interaction) {
    await interaction.deferReply({ ephemeral: true });
    try {
        await supabase.from('vendor_shop_items').upsert({ guild_id: interaction.guildId, item_key: 'm4', display_name: 'M4A1 Assault Carbine', cost_price: 1500, rcon_command_string: 'spawncache_global loot_weapon_bundle_m4 {username}' }, { onConflict: 'guild_id,item_key' });
        return await interaction.editReply({ content: '✅ **RETAIL INVENTORY SYNCED:** Store items successfully hardcoded back into cloud tables.' });
    } catch (err) { console.error(err); await interaction.editReply('❌ Failed inventory refresh.'); }
}
