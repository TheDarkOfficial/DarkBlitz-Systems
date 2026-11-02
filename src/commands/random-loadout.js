import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';

export const data = new SlashCommandBuilder()
    .setName('random-loadout')
    .setDescription('Generate a dynamic challenge build configuration for your next survival life cycle run.');

export async function execute(interaction) {
    await interaction.deferReply();

    const weaponPool = ['Mosin Only (No Scope)', 'Sporter .22 Challenge', 'Double-Barrel Shotgun + Slugs', 'Sledgehammer & Crossbow Only'];
    const gearPool = ['Hunting Leather Set', 'Full Neon Firefighter Suit', 'Bare Operator Chainsaw Pack', 'Gillie Suit Desert Stalker'];
    const vehiclePool = ['No Mobile Transports allowed', 'Bicycle/Foot Run Only', 'Decommissioned Scrap Sedan Only'];

    const chosenWeapon = weaponPool[Math.floor(Math.random() * weaponPool.length)];
    const chosenGear = gearPool[Math.floor(Math.random() * gearPool.length)];
    const chosenVehicle = vehiclePool[Math.floor(Math.random() * vehiclePool.length)];

    const challengeCardEmbed = new EmbedBuilder().setColor('#e67e22').setTitle('🎲 DARKBLITZ SURVIVAL LOADOUT GENERATOR MULTIPLIER 🎲')
        .setDescription(`⚠️ **NEW CHALLENGE ASSIGNED:** Accept this loadout configuration template for your next operation spawn row:\n\n💥 **Primary Weapon Array:** \`${chosenWeapon}\`\n👕 **Apparel Outfit Layer:**    \`${chosenGear}\`\n🚗 **Logistics Transport:**      \`${chosenVehicle}\`\n\n🎯 *Survive past 3 hours to multiply score values index multipliers!*`).setTimestamp();

    return await interaction.editReply({ embeds: [challengeCardEmbed] });
}
