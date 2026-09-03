import {
    SlashCommandBuilder,
    EmbedBuilder
} from 'discord.js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
    DatabasePool
} from '../core/DatabasePool.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = fs.existsSync(
    path.join(__dirname, '../../production.env')
) ? path.join(__dirname, '../../production.env')
    : path.join(__dirname, '../../config.env');
dotenv.config({ path: envPath });

const SCENARIOS = [
    { type: "success", amount: 1250, text: "You successfully code-raided a poorly secured plastic shelter on the edge of the map. You made off with a pristine high-tier sniper rifle and sold it for a massive 1250 cash!" },
    { type: "success", amount: 1500, text: "You set up a perfect ambush at the Northwest Airfield tents. You dropped a fully geared tier-4 player from 300 meters away and stripped his body, clearing 1500 cash." },
    { type: "success", amount: 950, text: "You stumbled upon a smoking dynamic military convoy before anyone else arrived. You quickly looted the high-tier crates and fenced the attachments for 950 cash." },
    { type: "success", amount: 2000, text: "You smoothly talked your way into a rival faction's Discord recruitment channel, gathered their base location, and sold the exact coordinates to a raiding clan for 2000 cash." },
    { type: "success", amount: 1100, text: "Equipped with a full NBC suit, you slipped into the toxic gas zone at Pavlovo and extracted rare medical crates, netting you 1100 cash on the black market." },
    { type: "failure", amount: -750, text: "You tried to sneak into a rival clan's compound through a broken wall, but you stepped directly onto a concealed landmine. Medical respawn and gear replacement costs you 750 cash." }
];

export const data = new SlashCommandBuilder()
    .setName('crime')
    .setDescription('Trigger a high stakes felony heist simulation check.');

export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId;
    const userId = interaction.user.id;
    const client = DatabasePool.acquirePool();

    try {
        const { data: config } = await client
            .from('guild_settings')
            .select('banking_currency_symbol')
            .eq('guild_id', guildId)
            .maybeSingle();
        const symbol = config?.banking_currency_symbol || '$';

        const profile = await DatabasePool.getOrCreateUser(
            guildId, userId, interaction.user.username
        );

        const item = SCENARIOS[Math.floor(Math.random() * SCENARIOS.length)];
        let newCash = Number(profile.cash || 0) + item.amount;
        if (newCash < 0) newCash = 0;

        await client
            .from('wallets')
            .update({ cash: newCash })
            .eq('guild_id', guildId)
            .eq('user_id', userId);

        const embed = new EmbedBuilder()
            .setColor(item.type === 'success' ? '#fbbf24' : '#475569')
            .setTitle(item.type === 'success' ? '🚨 Felony Heist: Success' : '🔒 Felony Heist: Intercepted')
            .setDescription(item.text)
            .addFields(
                { name: '💰 Heist Transaction', value: `\`${item.amount > 0 ? '+' : ''}${symbol}${item.amount}\``, inline: true },
                { name: '💵 Current Wallet', value: `\`${symbol}${newCash}\``, inline: true }
            );

        return await interaction.editReply({ embeds: [embed] });
    } catch (e) {
        console.error(e);
        await interaction.editReply('❌ Database heist logic desync.');
    }
}
