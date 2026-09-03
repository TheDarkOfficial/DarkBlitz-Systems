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
    { type: "success", amount: 250, text: "You spent 4 hours sorting ammunition crates and organizing the faction stash. The Clan Leader pays you 250 cash for your tedious labor." },
    { type: "success", amount: 320, text: "You searched a row of abandoned residential buildings in Chernogorsk. You managed to find a pristine sewing kit and some canned bacon, selling them to the local trader for 320 cash." },
    { type: "success", amount: 450, text: "You spent your shift patching up a badly damaged Ada 4x4, replacing the spark plug and radiator. The owner hooks you up with 450 cash for getting it running." },
    { type: "success", amount: 180, text: "You successfully cultivated and harvested a hidden plot of pumpkins and tomatoes near a forest stream, trading the yield to a passing group for 180 cash." },
    { type: "success", amount: 380, text: "You tracked a stag through the woods outside Novodmitrovsk. You skinned it cleanly and sold the venison and pelt to a campfire trader for 380 cash." },
    { type: "failure", amount: -150, text: "You spent hours chopping firewood in a torrential downpour. You didn't find any good lumber, caught a severe cold, and had to spend 150 cash on Tetracycline pills." }
];

export const data = new SlashCommandBuilder()
    .setName('work')
    .setDescription('Complete custom survival labor tasks loop.');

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
        const currentRank = await DatabasePool.synchronizeUserRank(
            guildId, interaction.member
        );

        const item = SCENARIOS[Math.floor(Math.random() * SCENARIOS.length)];
        let finalDelta = item.amount;

        if (item.type === 'success') {
            if (currentRank === 'VIP') finalDelta = Math.floor(finalDelta * 1.5);
            if (currentRank === 'Subscriber') finalDelta *= 2;
            if (['Staff', 'Admin', 'Owner'].includes(currentRank)) finalDelta *= 3;
        }

        const newCash = Number(profile.cash || 0) + finalDelta;
        await client
            .from('wallets')
            .update({ cash: newCash })
            .eq('guild_id', guildId)
            .eq('user_id', userId);

        const embed = new EmbedBuilder()
            .setColor(item.type === 'success' ? '#34d399' : '#f43f5e')
            .setTitle(item.type === 'success' ? '💼 Work: Success' : '⚠️ Work: Accident')
            .setDescription(item.text)
            .addFields(
                { name: '💰 Shift Payroll', value: `\`${finalDelta > 0 ? '+' : ''}${symbol}${finalDelta}\``, inline: true },
                { name: '💵 Wallet Cash', value: `\`${symbol}${newCash}\``, inline: true }
            );

        return await interaction.editReply({ embeds: [embed] });
    } catch (e) {
        console.error(e);
        await interaction.editReply('❌ Database sync failed.');
    }
}
