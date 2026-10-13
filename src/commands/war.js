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
    .setName('war')
    .setDescription('Access the Strategic War Core to declare territory sieges on enemy clan hex coordinates.')
    .addSubcommand(subcommand =>
        subcommand.setName('declare')
            .setDescription('Formally launch a territory warfare declaration statement against a targeted hex grid.')
            .addStringOption(option => option.setName('sector').setDescription('Enter target hex coordinate (e.g., C4, H11)').setRequired(true))
    );
export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId;
    const userId = interaction.user.id;
    const subcommand = interaction.options.getSubcommand();

    try {
        if (subcommand === 'declare') {
            const targetSector = interaction.options.getString('sector').toUpperCase().trim();

            const { data: attackingFaction } = await supabase
                .from('faction_registries')
                .select('*')
                .eq('guild_id', guildId)
                .eq('leader_id', userId)
                .maybeSingle();

            if (!attackingFaction) {
                return await interaction.editReply('❌ **Clearance Error:** You must be a registered Faction Leader inside the mainframe registries to declare formal war actions.');
            }

            const { data: defendingFaction } = await supabase
                .from('faction_registries')
                .select('*')
                .eq('guild_id', guildId)
                .eq('claimed_territory_sector', targetSector)
                .maybeSingle();

            if (!defendingFaction) {
                return await interaction.editReply('❌ **Target Vector Empty:** Sector coordinate grid `' + targetSector + '` contains no registered or claimed enemy faction infrastructure.');
            }

            if (defendingFaction.id === attackingFaction.id) {
                return await interaction.editReply('❌ **Mainframe Loop Intercept:** You cannot declare a state of war against your own coordinate perimeter layout.');
            }

            const vulnerabilityTimeDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

            await supabase.from('faction_wars').insert([{
                guild_id: guildId,
                attacker_faction_id: attackingFaction.id,
                defender_faction_id: defendingFaction.id,
                target_sector: targetSector,
                vulnerability_opens_at: vulnerabilityTimeDate,
                is_active_siege: true
            }]);

            const declarationMessage = `⚔️ **MAINFRAME WARFARE PROTOCOL ENGAGED: SIEGE DECLARATION RECORDED** ⚔️
==================================================================
🔺 **Aggressor Clan:**     **${attackingFaction.faction_name}** [\`${attackingFaction.faction_tag}\`]
🔻 **Defending Target:**    **${defendingFaction.faction_name}** [\`${defendingFaction.faction_tag}\`]
🌐 **Contested Sector:**    🗺️ Hex Vector Grid: \`${targetSector}\`
⏳ **Vulnerability Clock:** ⏳ \`24-Hour Preparation Phase Initialized. Structural shielding expires tomorrow.\`
==================================================================
*Notice: Infiltration alerts and perimeter parsing multipliers are now tracking cross-faction activity near this quadrant.*`;

            return await interaction.editReply({ content: declarationMessage });
        }
    } catch (e) {
        console.error(e);
        await interaction.editReply('❌ System Error: Could not execute tactical conflict declaration loops.');
    }
}
