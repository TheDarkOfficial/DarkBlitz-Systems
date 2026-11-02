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
    .setName('kd')
    .setDescription('Extract your live in-game kill/death efficiency metrics from the mainframe tables.')
    .addUserOption(option => option.setName('operator').setDescription('Select another target operator to check metrics').setRequired(false));

export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId;
    const targetUser = interaction.options.getUser('operator') || interaction.user;

    try {
        const { data: stats } = await supabase
            .from('player_combat_stats')
            .select('*')
            .eq('guild_id', guildId)
            .eq('user_id', targetUser.id)
            .maybeSingle();

        const kills = Number(stats?.kills || 0);
        const deaths = Number(stats?.deaths || 0);
        const currentStreak = Number(stats?.current_streak || 0);
        const highestStreak = Number(stats?.highest_streak || 0);

        // Expanded core metrics hook bindings
        const zombieKills = Number(stats?.zombie_kills || 0);
        const animalKills = Number(stats?.animal_kills || 0);
        const suicides = Number(stats?.suicides || 0);
        const longestKill = Number(stats?.longest_kill_meters || 0);

        const kdRatio = deaths === 0 ? kills.toFixed(2) : (kills / deaths).toFixed(2);

        const kdEmbed = new EmbedBuilder()
            .setColor('#c0392b')
            .setTitle('📊 Mainframe Extraction: Combat Signature Profile')
            .setDescription('Displaying operational logs recorded for <@' + targetUser.id + '>.')
            .addFields(
                { name: '⚔️ Operator Kills', value: '`' + kills + '` PvP Eliminations', inline: true },
                { name: '💀 Service Deaths', value: '`' + deaths + '` Casualties', inline: true },
                { name: '📈 Efficiency Ratio', value: '`' + kdRatio + '` K/D', inline: true },
                { name: '🧟 Infected Kills', value: '`' + zombieKills + '` Zombie Kills', inline: true },
                { name: '🦌 Wildlife Kills', value: '`' + animalKills + '` Animal Kills', inline: true },
                { name: '🔏 Self-Suicides', value: '`' + suicides + '` Handled', inline: true },
                { name: '📏 Ballistics telemetry', value: '📏 Longest Strike: **' + longestKill.toFixed(2) + ' meters**', inline: false },
                { name: '🔥 Combat Streaks', value: '🔥 Active: **' + currentStreak + '** /🏆 Historical Peak: **' + highestStreak + '**', inline: false }
            )
            .setTimestamp();

        return await interaction.editReply({ embeds: [kdEmbed] });
    } catch (e) {
        console.error(e);
        await interaction.editReply('❌ Telemetry Error: Failed to extract combat metrics matrix.');
    }
}
