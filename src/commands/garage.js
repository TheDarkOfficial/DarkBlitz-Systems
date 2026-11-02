import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import RconService from '../core/RconService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = fs.existsSync(path.join(__dirname, '../../production.env'))
    ? path.join(__dirname, '../../production.env') : path.join(__dirname, '../../config.env');
dotenv.config({ path: envPath });
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

export const data = new SlashCommandBuilder()
    .setName('garage')
    .setDescription('Access the secure safezone multi-tenant automated vehicle parking vaults.')
    .addSubcommand(sub => sub.setName('park').setDescription('Despawn and store your mobile unit from inside an active safezone grid perimeter.')
        .addStringOption(o => o.setName('car-id').setDescription('Specify vehicle ID/License code').setRequired(true)))
    .addSubcommand(sub => sub.setName('retrieve').setDescription('Spawn your parked vehicle asset back out into the active game world vectors.')
        .addStringOption(o => o.setName('car-id').setDescription('Specify archived vehicle asset code').setRequired(true)));

export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId; const userId = interaction.user.id;
    const subcommand = interaction.options.getSubcommand();
    const targetCarIdNode = interaction.options.getString('car-id').toUpperCase().trim();

    try {
        const { data: srv } = await supabase.from('guild_settings').select('nitrado_token, nitrado_server_id').eq('guild_id', guildId).maybeSingle();
        const { data: profile } = await supabase.from('wallets').select('username, targeted_checkpoint_coords').eq('guild_id', guildId).eq('user_id', userId).maybeSingle();
        if (!profile?.username || profile.username.startsWith('User_')) return await interaction.editReply('❌ Error: Link account via /register first.');

        if (subcommand === 'park') {
            if (srv?.nitrado_token && srv?.nitrado_server_id) {
                await RconService.executeConsoleCommand(srv.nitrado_token, srv.nitrado_server_id, `despawn_vehicle_actor ${profile.username} ${targetCarIdNode}`);
            }
            await supabase.from('virtual_garages').upsert({ guild_id: guildId, user_id: userId, vehicle_license_code: targetCarIdNode, vaulted_at: new Date().toISOString() });
            return await interaction.editReply(`📥 **VIRTUAL PARKING GARAGE VAULT SECURED:** Mobile unit \`[${targetCarIdNode}]\` successfully cleared from map cells and archived securely under your wallet footprint!`);
        }

        if (subcommand === 'retrieve') {
            const { data: storedCar } = await supabase.from('virtual_garages').select('*').eq('guild_id', guildId).eq('user_id', userId).eq('vehicle_license_code', targetCarIdNode).maybeSingle();
            if (!storedCar) return await interaction.editReply('❌ **Garage Deficit:** Specified vehicle asset code is not archived within your parking slots.');

            const targetSpawnVectorCoords = profile.targeted_checkpoint_coords || '045112';
            if (srv?.nitrado_token && srv?.nitrado_server_id) {
                await RconService.executeConsoleCommand(srv.nitrado_token, srv.nitrado_server_id, `spawnvehicle_global ${targetCarIdNode} ${targetSpawnVectorCoords}`);
            }
            await supabase.from('virtual_garages').delete().eq('id', storedCar.id);
            return await interaction.editReply(`🚗 **VEHICLE ENTITY RETRIEVED FROM VAULTS:** Asset \`[${targetCarIdNode}]\` materialized successfully over-the-air down onto coordinate destination vectors: \`${targetSpawnVectorCoords}\`!`);
        }
    } catch (e) { console.error(e); await interaction.editReply('❌ Garage Interface Failure.'); }
}
