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
    .setName('inventory')
    .setDescription('View your current inventory of weapon kits, store items, and reward properties.');

export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId;
    const userId = interaction.user.id;

    try {
        const { data: wallet } = await supabase
            .from('wallets')
            .select('inventory')
            .eq('guild_id', guildId)
            .eq('user_id', userId)
            .maybeSingle();

        const items = wallet?.inventory || [];

        if (items.length === 0) {
            return await interaction.editReply({ content: '📦 **INVENTORY EMPTY:** Your profile data storage file contains no items or weapon kits. Use server shops to acquire assets!' });
        }

        const list = items.map((item, index) => (index + 1) + '. **' + (item.name || item) + '**').join('\n');

        const responseText = '### 📦 ACCOUNT STORAGE INVENTORY\n* **User:** <@' + userId + '>\n\n' + list;
        return await interaction.editReply({ content: responseText });
    } catch (error) {
        console.error('❌ Error executing inventory search loop:', error);
        await interaction.editReply({ content: '❌ An internal profile synchronization error blocked your inventory storage search.' });
    }
}
