import { SlashCommandBuilder, ChannelType, PermissionFlagsBits, EmbedBuilder } from 'discord.js';

export const data = new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('Open a private high-clearance support ticket with the server operations staff.')
    .addStringOption(o => o.setName('reason').setDescription('Briefly state your dispute issue or rule infraction report').setRequired(true));

export async function execute(interaction) {
    await interaction.deferReply({ ephemeral: true });
    const guild = interaction.guild;
    const user = interaction.user;
    const issueReasonStringText = interaction.options.getString('reason');

    try {
        const ticketChannelNodeInstance = await guild.channels.create({
            name: `ticket-${user.username}`,
            type: ChannelType.GuildText,
            permissionOverwrites: [
                { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
                { id: user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] }
            ]
        });

        const supportNoticeEmbed = new EmbedBuilder().setColor('#f1c40f').setTitle('1. 🎫 SURVIVAL DISPUTE CONTROL CHANNEL ACTIVE 🎫')
            .setDescription(`👤 **Filing Player:** <@${user.id}>\n1. 📝 **Infraction Reason Statement:** \`${issueReasonStringText}\`\n\n📋 Staff operations have been synced. Provide screenshots or clip metadata lines below.`).setTimestamp();

        await ticketChannelNodeInstance.send({ content: `👋 Welcome <@${user.id}> | Server Administrators Pinged.`, embeds: [supportNoticeEmbed] });
        return await interaction.editReply({ content: `✅ **SUPPORT INTERFACE PROVISIONED:** Your private ticket lane has opened cleanly: <#${ticketChannelNodeInstance.id}>.` });
    } catch (e) {
        console.error(e);
        return await interaction.editReply('❌ Ticket creation matrix failure.');
    }
}
