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
    { type: "success", amount: 3500, text: "You agreed to act as literal sniper bait for a friendly faction at the military base. You survived the bullets whizzing past your head, and your squad paid you a terrifying 3500 cash." },
    { type: "success", amount: 1800, text: "A mad scientist trader paid you 1800 cash to consume an unknown, glowing chemical compound. Your screen is vibrating wildly, but hey... you got paid." },
    { type: "success", amount: 2200, text: "You ran completely naked through a highly populated city screaming over voice chat to distract a hostile squad while your friends locked down a building. They rewarded your bravery with 2200 cash." },
    { type: "success", amount: 4000, text: "You took a literal shotgun blast to your plate carrier to protect your VIP faction member during a hostage exchange. They patched you up and handed you 4000 cash." },
    { type: "success", amount: 1500, text: "You knowingly traded mysterious, questionable steaks to a desperate group of fresh spawns on the coast. They didn't ask questions and handed over 1500 cash." },
    { type: "failure", amount: -1800, text: "You tried to melee a massive pack of infected zombies with nothing but a screwdriver to save ammo. You got pinned, shredded to pieces, and lost 1800 cash worth of gear before waking up on the beach." }
];

export const data = new SlashCommandBuilder()
    .setName('slut')
    .setDescription('Execute high risk tactical scavenging check.');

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
            .setColor(item.type === 'success' ? '#38bdf8' : '#e11d48')
            .setTitle(item.type === 'success' ? '💋 Street Operations: Success' : '💀 Street Operations: Fatality')
            .setDescription(item.text)
            .addFields(
                { name: '💰 Pocket Shift', value: `\`${item.amount > 0 ? '+' : ''}${symbol}${item.amount}\``, inline: true },
                { name: '💵 Current Wallet', value: `\`${symbol}${newCash}\``, inline: true }
            );

        return await interaction.editReply({ embeds: [embed] });
    } catch (e) {
        console.error(e);
        await interaction.editReply('❌ Database desync.');
    }
}
