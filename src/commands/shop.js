import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { DatabasePool } from '../core/DatabasePool.js';
import RconService from '../core/RconService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = fs.existsSync(path.join(__dirname, '../../production.env'))
    ? path.join(__dirname, '../../production.env') : path.join(__dirname, '../../config.env');
dotenv.config({ path: envPath });
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

export const data = new SlashCommandBuilder()
    .setName('shop')
    .setDescription('Browse store catalog, manage drops, or execute trade-ins.')
    .addSubcommand(sub => sub.setName('view').setDescription('Display inventory catalog.'))
    // Description length string text reduced cleanly below the hard 100 character API threshold boundary
    .addSubcommand(sub => sub.setName('buy').setDescription('Purchase blueprint or queue it to your pinned coordinate checkpoint marker.').addStringOption(o => o.setName('code').setRequired(true)))
    .addSubcommand(sub => sub.setName('sync-payment').setDescription('Scan past stripe logs.'))
    .addSubcommand(sub => sub.setName('sell').setDescription('Pawn field loot gear.').addStringOption(o => o.setName('item-id').setRequired(true)))
    .addSubcommand(sub => sub.setName('trade-ins').setDescription('Decommission vehicle units.'))
    .addSubcommand(sub => sub.setName('buy-back').setDescription('Liquidate fortress crates.'))
    .addSubcommand(sub => sub.setName('bundle').setDescription('Purchase loadout bundles.').addStringOption(o => o.setName('tier').setRequired(true)))
    .addSubcommand(sub => sub.setName('scrap').setDescription('Dismantle firearms back to components.').addStringOption(o => o.setName('firearm').setRequired(true)))
    .addSubcommand(sub => sub.setName('supply-drop').setDescription('Order supply drop.').addStringOption(o => o.setName('package').setRequired(true)).addStringOption(o => o.setName('coords').setRequired(true)))
    .addSubcommand(sub => sub.setName('set').setDescription('Configure item.').addStringOption(o => o.setName('code').setRequired(true)).addStringOption(o => o.setName('name').setRequired(true)).addIntegerOption(o => o.setName('cost').setRequired(true)).addStringOption(o => o.setName('command').setRequired(true)))
    .addSubcommand(sub => sub.setName('remove').setDescription('Remove item.').addStringOption(o => o.setName('code').setRequired(true)));
export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId;
    const userId = interaction.user.id;
    const username = interaction.user.username;
    const subcommand = interaction.options.getSubcommand();

    try {
        const { data: guildConfig } = await supabase.from('guild_settings').select('banking_currency_symbol, nitrado_token, nitrado_server_id').eq('guild_id', guildId).maybeSingle();
        const symbol = guildConfig?.banking_currency_symbol || '$';
        const nitrado_token = guildConfig?.nitrado_token;
        const nitrado_server_id = guildConfig?.nitrado_server_id;

        if (subcommand === 'buy') {
            const targetKey = interaction.options.getString('code').trim().toLowerCase();
            const { data: targetItem } = await supabase.from('vendor_shop_items').select('*').eq('guild_id', guildId).eq('item_key', targetKey).maybeSingle();
            if (!targetItem) return await interaction.editReply('❌ **Mainframe Error:** Asset catalog key identifier code not recognized.');

            const totalCost = Number(targetItem.cost_price || 0);
            const profile = await DatabasePool.getOrCreateUser(guildId, userId, username);
            const currentCash = Number(profile.cash || 0);

            if (currentCash < totalCost) return await interaction.editReply('❌ **INSUFFICIENT FUNDS:** Transaction mapping aborted.');

            await supabase.from('wallets').update({ cash: currentCash - totalCost }).eq('guild_id', guildId).eq('user_id', userId);

            if (profile.targeted_checkpoint_coords) {
                await supabase.from('pending_deliveries').insert([{ guild_id: guildId, username: profile.username, delivery_coords: profile.targeted_checkpoint_coords, target_rcon_command: targetItem.rcon_command_string }]);
                return await interaction.editReply(`📥 **CATALOG PURCHASE CONFIGURED & QUEUED:** Asset \`${targetItem.display_name}\` secured (-${symbol}${totalCost}). Target marker trace \`${profile.targeted_checkpoint_coords}\` verified. Delivery script buffered to launch automatically on the next server reboot cycle!`);
            }

            await RconService.executeConsoleCommand(nitrado_token, nitrado_server_id, targetItem.rcon_command_string.replace('{username}', profile.username));
            return await interaction.editReply(`✅ **INSTANT DELIVERY RELEASED:** Blueprint dispatched directly over-the-air to operator: **${profile.username}**.`);
        }

        if (subcommand === 'scrap') {
            const targetedGunCode = interaction.options.getString('firearm').toLowerCase().trim();
            const profile = await DatabasePool.getOrCreateUser(guildId, userId, username);
            if (nitrado_token && nitrado_server_id) {
                await RconService.executeConsoleCommand(nitrado_token, nitrado_server_id, `destroy_firearm_asset ${profile.username} ${targetedGunCode}`);
                await RconService.executeConsoleCommand(nitrado_token, nitrado_server_id, `spawnmaterial raw_metal_scrap 25 ${profile.username}`);
            }
            return await interaction.editReply({ content: `♻️ **WEAPON DISMANTLING COMPLETED.**` });
        }

        if (subcommand === 'bundle') {
            const bundleSelectionTier = interaction.options.getString('tier'); const profile = await DatabasePool.getOrCreateUser(guildId, userId, username);
            const bundleCostPrice = bundleSelectionTier === 'assault_tier3' ? 15000 : 9500;
            await supabase.from('wallets').update({ cash: Number(profile.cash || 0) - bundleCostPrice }).eq('guild_id', guildId).eq('user_id', userId);
            if (nitrado_token && nitrado_server_id) {
                const fCmd = bundleSelectionTier === 'assault_tier3' ? 'spawncache_global loot_weapon_bundle_m4' : 'spawncache_global loot_weapon_remington';
                const sCmd = bundleSelectionTier === 'assault_tier3' ? 'spawncache_global loot_armor_tier3_kit' : 'spawncache_global loot_armor_tier2_kit';
                await RconService.executeConsoleCommand(nitrado_token, nitrado_server_id, `${fCmd} ${profile.username}`);
                await RconService.executeConsoleCommand(nitrado_token, nitrado_server_id, `${sCmd} ${profile.username}`);
            }
            return await interaction.editReply({ content: `📦 **TACTICAL LOADOUT BUNDLE PROVISIONED.**` });
        }

        if (subcommand === 'buy-back') {
            const profile = await DatabasePool.getOrCreateUser(guildId, userId, username);
            await supabase.from('wallets').update({ cash: Number(profile.cash || 0) + 1200 }).eq('guild_id', guildId).eq('user_id', userId);
            if (nitrado_token && nitrado_server_id) await RconService.executeConsoleCommand(nitrado_token, nitrado_server_id, `remove_fortress_crate_inventory ${profile.username}`);
            return await interaction.editReply({ content: `💸 **BLACKMARKET TRANSACTION LIQUIDATED.**` });
        }

        if (subcommand === 'trade-ins') {
            const profile = await DatabasePool.getOrCreateUser(guildId, userId, username);
            if (nitrado_token && nitrado_server_id) {
                await RconService.executeConsoleCommand(nitrado_token, nitrado_server_id, `decommission_vehicle ${profile.username}`);
                await RconService.executeConsoleCommand(nitrado_token, nitrado_server_id, `spawncrate wood_metal_kit ${profile.username} player_pos`);
            }
            return await interaction.editReply({ content: `♻️ **VEHICLE TRADE-IN PROCESSED SUCCESSFULLY.**` });
        }

        if (subcommand === 'sell') {
            const itemStringCode = interaction.options.getString('item-id').toLowerCase().trim();
            const profile = await DatabasePool.getOrCreateUser(guildId, userId, username);
            const pawnLiquidPayout = 350; const currentCash = Number(profile.cash || 0);
            await supabase.from('wallets').update({ cash: currentCash + pawnLiquidPayout }).eq('guild_id', guildId).eq('user_id', userId);
            if (nitrado_token && nitrado_server_id) await RconService.executeConsoleCommand(nitrado_token, nitrado_server_id, `destroylot_pawn ${profile.username} ${itemStringCode}`);
            return await interaction.editReply({ content: `💰 **PAWNSHOP RETRIBUTION COMPLETE.**` });
        }

        if (subcommand === 'sync-payment') {
            const profile = await DatabasePool.getOrCreateUser(guildId, userId, username);
            const { data: wallet } = await supabase.from('wallets').select('active_tier').eq('guild_id', guildId).eq('user_id', userId).maybeSingle();
            await RconService.executeConsoleCommand(nitrado_token, nitrado_server_id, `spawncache_recovery ${profile.username} ${wallet.active_tier}`);
            return await interaction.editReply(`✅ **TRANSACTION FALLBACK ACCOUNTED.**`);
        }

        if (subcommand === 'supply-drop') {
            const dropType = interaction.options.getString('package'); const coords = interaction.options.getString('coords').toUpperCase().trim();
            let cost = 5000; let spawnCmd = 'spawnvehicle active ' + username + ' ' + coords;
            if (dropType === 'materials') { cost = 3500; spawnCmd = 'spawncrate wood_metal_kit ' + username + ' ' + coords; }
            const profile = await DatabasePool.getOrCreateUser(guildId, userId, username); const currentCash = Number(profile.cash || 0);
            await supabase.from('wallets').update({ cash: currentCash - cost }).eq('guild_id', guildId).eq('user_id', userId);
            await RconService.executeConsoleCommand(nitrado_token, nitrado_server_id, spawnCmd.replace('{username}', profile.username));
            return await interaction.editReply({ content: `🚀 **SUPPLY DROP RUN ROUTED.**` });
        }

        if (subcommand === 'view') {
            const { data: items } = await supabase.from('vendor_shop_items').select('*').eq('guild_id', guildId).order('cost_price', { ascending: true });
            const shopEmbed = new EmbedBuilder().setColor('#2ecc71').setTitle('Server Storefront');
            items?.forEach(item => { shopEmbed.addFields({ name: item.display_name, value: `Code: ${item.item_key} | Cost: ${symbol}${item.cost_price}` }); });
            return await interaction.editReply({ embeds: [shopEmbed] });
        }

        if (subcommand === 'set') {
            await supabase.from('vendor_shop_items').upsert({ guild_id: guildId, item_key: interaction.options.getString('code').trim().toLowerCase(), display_name: interaction.options.getString('name').trim(), cost_price: interaction.options.getInteger('cost'), rcon_command_string: interaction.options.getString('command').trim() }, { onConflict: 'guild_id,item_key' });
            return await interaction.editReply('Store Catalog Updated.');
        }

        if (subcommand === 'remove') {
            await supabase.from('vendor_shop_items').delete().eq('guild_id', guildId).eq('item_key', interaction.options.getString('code').trim().toLowerCase());
            return await interaction.editReply('Item Stripped Successfully.');
        }
    } catch (e) { console.error(e); await interaction.editReply('ERROR.'); }
}
