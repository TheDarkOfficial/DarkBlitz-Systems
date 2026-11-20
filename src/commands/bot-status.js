import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';

export const data = new SlashCommandBuilder()
    .setName('bot-status')
    .setDescription('Pulls a diagnostic health overwatch check tracking mainframe processing metrics.');

export async function execute(interaction) {
    await interaction.deferReply();

    const latency = Date.now() - interaction.createdTimestamp;
    const memoryUsage = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2);

    const statusEmbed = new EmbedBuilder()
        .setColor('#e67e22')
        .setTitle('📟 DarkBlitz Mainframe: Telemetry Diagnostic Diagnostics')
        .setDescription('Infrastructure nodes operating within green parameters.')
        .addFields(
            { name: '🛰️ Network Latency Ping', value: '`' + latency + 'ms`', inline: true },
            { name: '💾 Active Processing Allocation', value: '`' + memoryUsage + ' MB Heap`', inline: true },
            { name: '📡 System State Status', value: '`🟢 OPERATIONAL`', inline: true }
        )
        .setTimestamp();

    return await interaction.editReply({ embeds: [statusEmbed] });
}
