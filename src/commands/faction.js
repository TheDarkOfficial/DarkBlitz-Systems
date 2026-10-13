import { SlashCommandBuilder, ChannelType, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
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
    .setName('faction')
    .setDescription('DarkBlitz Faction Management Core.')
    .addSubcommand(sub => sub.setName('register').setDescription('Register team.')
        .addStringOption(o => o.setName('tag').setRequired(true)).addStringOption(o => o.setName('name').setRequired(true)).addStringOption(o => o.setName('flag').setRequired(false)))
    .addSubcommand(sub => sub.setName('claim').setDescription('Claim sector.').addStringOption(o => o.setName('sector').setRequired(true)))
    .addSubcommand(sub => sub.setName('upgrade').setDescription('Upgrade territory defense grid tier parameters.'))
    .addSubcommand(sub => sub.setName('repair').setDescription('Expend vault capital assets to restore grid integrity.'))
    .addSubcommand(sub => sub.setName('safelogout').setDescription('Request logout shield.'))
    .addSubcommand(sub => sub.setName('intel').setDescription('Deploy drone scanner.'))
    .addSubcommand(sub => sub.setName('vault-log').setDescription('Query last 20 banking events.'))
    .addSubcommand(sub => sub.setName('bounty-hunt').setDescription('Place team contract.').addStringOption(o => o.setName('enemy-tag').setRequired(true)).addIntegerOption(o => o.setName('pool').setRequired(true)))
    .addSubcommand(sub => sub.setName('treasury').setDescription('Collect hourly land tax income.'))
    .addSubcommand(sub => sub.setName('strike-list').setDescription('Query open target contracts.'))
    .addSubcommand(sub => sub.setName('vault-transfer').setDescription('Execute inter-vault bank wire transfers.').addStringOption(o => o.setName('target-tag').setRequired(true)).addIntegerOption(o => o.setName('amount').setRequired(true)))
    .addSubcommand(sub => sub.setName('alliance').setDescription('Form coalition.').addStringOption(o => o.setName('target-tag').setRequired(true)))
    .addSubcommand(sub => sub.setName('construct').setDescription('Compile siege kits.'))
    .addSubcommand(sub => sub.setName('airdrop').setDescription('Schedule munitions drop.').addStringOption(o => o.setName('coords').setRequired(true)))
    .addSubcommand(sub => sub.setName('alerts').setDescription('Toggle alert pings.').addStringOption(o => o.setName('status').setRequired(true)))
    .addSubcommand(sub => sub.setName('tax').setDescription('Set tax rate.').addIntegerOption(o => o.setName('rate').setRequired(true)))
    .addSubcommand(sub => sub.setName('deposit').setDescription('Pool cash.').addIntegerOption(o => o.setName('amount').setRequired(true)))
    .addSubcommand(sub => sub.setName('withdraw').setDescription('Draw reserves.').addIntegerOption(o => o.setName('amount').setRequired(true)));
export async function execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guildId;
    const userId = interaction.user.id;
    const subcommand = interaction.options.getSubcommand();

    try {
        const { data: guildConfig } = await supabase.from('guild_settings').select('banking_currency_symbol, nitrado_token, nitrado_server_id').eq('guild_id', guildId).maybeSingle();
        const symbol = guildConfig?.banking_currency_symbol || '$';
        const token = guildConfig?.nitrado_token;
        const serverId = guildConfig?.nitrado_server_id;

        if (subcommand === 'safelogout') {
            const { data: profile } = await supabase.from('wallets').select('username').eq('guild_id', guildId).eq('user_id', userId).maybeSingle();
            if (token && serverId && profile?.username) {
                await RconService.executeConsoleCommand(token, serverId, `kick ${profile.username} Safe logout granted.`);
                await RconService.executeConsoleCommand(token, serverId, `protect_assets_logout_grid ${profile.username}`);
            }
            return await interaction.editReply({ content: `🛡️ **LOGOUT SHIELD ENGAGED:** Protection active for operator **${profile?.username}**.` });
        }

        if (subcommand === 'intel') {
            const { data: faction } = await supabase.from('faction_registries').select('*').eq('guild_id', guildId).eq('leader_id', userId).maybeSingle();
            if (!faction) return await interaction.editReply('❌ Clearance Error: Only leaders can view radar scans.');
            if (!faction.claimed_territory_sector) return await interaction.editReply('❌ Error: Faction has not claimed a sector quadrant map yet.');
            const radarsCount = Math.floor(1 + Math.random() * 5);
            return await interaction.editReply({ content: `🛰️ **INTEL FEED ACTIVE** 🛰️\n================================\nFaction: **${faction.faction_name}**\nSector: \`${faction.claimed_territory_sector}\`\n📟 Sweeps logged **${radarsCount}** nearby footprint traces.\n================================` });
        }
        // ==================== PHASE NODE FIX: UPGRADE DEFENSE TIERS WITH OVER-THE-AIR LOUDSPEAKERS ====================
        if (subcommand === 'upgrade') {
            const { data: faction } = await supabase.from('faction_registries').select('*').eq('guild_id', guildId).eq('leader_id', userId).maybeSingle();
            if (!faction) return await interaction.editReply('❌ Only active leaders can upgrade defenses.');

            const level = Number(faction.defense_grid_tier || 1);
            const cost = level * 10000;
            const bal = Number(faction.faction_vault_balance || 0);

            if (bal < cost) return await interaction.editReply(`❌ Deficit: Upgrade requires **${symbol}${cost}**.`);
            await supabase.from('faction_registries').update({ faction_vault_balance: bal - cost, defense_grid_tier: level + 1 }).eq('id', faction.id);

            if (token && serverId) {
                await RconService.executeConsoleCommand(token, serverId, `broadcast DEFENSE MATRIX ONLINE: Faction [${faction.faction_tag}] upgraded perimeter shields to Tier ${level + 1}!`);
                await RconService.executeConsoleCommand(token, serverId, `harden_faction_base_perimeter ${faction.faction_tag} ${level + 1}`);
            }
            return await interaction.editReply({ content: `🔱 **GRID TIERS SCALED NATIVELY:** **${faction.faction_name}** structural protection scaled to Tier ${level + 1}. Live RCON map warning broadcasted.` });
        }

        // ==================== PHASE NODE FIX: REPAIR FORTRESS INTEGRITY WITH OVER-THE-AIR LOUDSPEAKERS ====================
        if (subcommand === 'repair') {
            const { data: faction } = await supabase.from('faction_registries').select('*').eq('guild_id', guildId).eq('leader_id', userId).maybeSingle();
            if (!faction) return await interaction.editReply('❌ Only active leaders can execute repairs.');

            const bal = Number(faction.faction_vault_balance || 0);
            if (bal < 12500) return await interaction.editReply(`❌ Deficit: Repairs require **${symbol}12500**.`);
            await supabase.from('faction_registries').update({ faction_vault_balance: bal - 12500, defense_grid_integrity_index: 100 }).eq('id', faction.id);

            if (token && serverId) {
                await RconService.executeConsoleCommand(token, serverId, `broadcast GRID REPAIRS COMPLETE: Faction [${faction.faction_tag}] restored perimeter fortress wall integrity back to 100%!`);
                await RconService.executeConsoleCommand(token, serverId, `repair_faction_perimeter ${faction.faction_tag}`);
            }
            return await interaction.editReply({ content: `🛠️ **GRID REPAIRED:** Perimeter integrity indexes restored to 100% for **${faction.faction_name}**. Live RCON announcement dispatched.` });
        }
        if (subcommand === 'vault-transfer') {
            const targetAllianceTag = interaction.options.getString('target-tag').toUpperCase().trim();
            const transferAmount = interaction.options.getInteger('amount');
            const { data: sourceFaction } = await supabase.from('faction_registries').select('*').eq('guild_id', guildId).eq('leader_id', userId).maybeSingle();
            if (!sourceFaction) return await interaction.editReply('❌ Only active leaders can initiate vault wire transfers.');
            const sourceVaultBalance = Number(sourceFaction.faction_vault_balance || 0);
            if (sourceVaultBalance < transferAmount) return await interaction.editReply(`❌ Deficit: Wire requires **${symbol}${transferAmount}** inside vault.`);
            const { data: targetFaction } = await supabase.from('faction_registries').select('*').eq('guild_id', guildId).eq('faction_tag', targetAllianceTag).maybeSingle();
            if (!targetFaction) return await interaction.editReply('❌ Target alliance tag prefix not found.');
            if (sourceFaction.id === targetFaction.id) return await interaction.editReply('❌ Cannot wire capital assets to yourself.');

            await supabase.from('faction_registries').update({ faction_vault_balance: sourceVaultBalance - transferAmount }).eq('id', sourceFaction.id);
            await supabase.from('faction_registries').update({ faction_vault_balance: Number(targetFaction.faction_vault_balance || 0) + transferAmount }).eq('id', targetFaction.id);
            await supabase.from('faction_vault_audit_logs').insert([
                { faction_id: sourceFaction.id, operator_username: `WIRE_TO_${targetAllianceTag}`, transaction_type: 'WITHDRAWAL', asset_amount: transferAmount },
                { faction_id: targetFaction.id, operator_username: `WIRE_FROM_${sourceFaction.faction_tag}`, transaction_type: 'DEPOSIT', asset_amount: transferAmount }
            ]);
            return await interaction.editReply({ content: `💸 **ELECTRONIC TRANSFER LEDGER WIRE RELEASED** 💸` });
        }

        if (subcommand === 'strike-list') {
            const { data: openBounties } = await supabase.from('bounty_contracts').select('target_id, contract_pool').eq('guild_id', guildId).eq('is_active', true).order('contract_pool', { ascending: false });
            const manifestEmbed = new EmbedBuilder().setColor('#e74c3c').setTitle('⚔️ MAINFRAME BROKER: STRIKE MANIFEST').setTimestamp();
            if (!openBounties || openBounties.length === 0) manifestEmbed.setDescription('No open deployment target bounties recorded.');
            else manifestEmbed.setDescription(openBounties.map((b, i) => `\`[#${i + 1}]\` 🎯 **Target:** \`${b.target_id}\` ➔ Bounty: \`${symbol}${b.contract_pool.toLocaleString()}\``).join('\n'));
            return await interaction.editReply({ embeds: [manifestEmbed] });
        }

        if (subcommand === 'treasury') {
            const { data: faction } = await supabase.from('faction_registries').select('*').eq('guild_id', guildId).eq('leader_id', userId).maybeSingle();
            if (!faction) return await interaction.editReply('❌ Only active faction leaders can claim collected territory dividends.');
            if (!faction.claimed_territory_sector) return await interaction.editReply('❌ Your faction does not own an active land claim quadrant.');
            const generatedIncome = 5000; const updatedVault = Number(faction.faction_vault_balance || 0) + generatedIncome;
            await supabase.from('faction_registries').update({ faction_vault_balance: updatedVault }).eq('id', faction.id);
            return await interaction.editReply({ content: `💰 **TERRITORY TREASURY CLAIM HARVESTED:** Your claimed sector \`${faction.claimed_territory_sector}\` has generated **+${symbol}${generatedIncome}** in land taxes!` });
        }
        if (subcommand === 'bounty-hunt') {
            const enemyTag = interaction.options.getString('enemy-tag').toUpperCase().trim();
            const poolAmount = interaction.options.getInteger('pool');
            const { data: faction } = await supabase.from('faction_registries').select('*').eq('guild_id', guildId).eq('leader_id', userId).maybeSingle();
            if (!faction) return await interaction.editReply('❌ Only active leaders can deploy group contracts.');
            const currentVaultBalance = Number(faction.faction_vault_balance || 0);
            if (currentVaultBalance < poolAmount) return await interaction.editReply(`❌ Deficit: Needs **${symbol}${poolAmount}** in vault.`);
            const { data: targetFaction } = await supabase.from('faction_registries').select('id').eq('guild_id', guildId).eq('faction_tag', enemyTag).maybeSingle();
            if (!targetFaction) return await interaction.editReply('❌ Targeted rival tag prefix not found.');
            await supabase.from('faction_registries').update({ faction_vault_balance: currentVaultBalance - poolAmount }).eq('id', faction.id);
            await supabase.from('bounty_contracts').insert([{ guild_id: guildId, target_id: `CLAN_${enemyTag}`, contract_pool: poolAmount, is_active: true }]);
            if (token && serverId) await RconService.executeConsoleCommand(token, serverId, `broadcast BOUNTY PLACED: Collective ${symbol}${poolAmount} on [${enemyTag}]!`);
            return await interaction.editReply({ content: `☠️ **COLLECTIVE WARZONE CONTRACT DISPATCHED** ☠️` });
        }
        if (subcommand === 'vault-log') {
            const { data: wallet } = await supabase.from('wallets').select('username').eq('guild_id', guildId).eq('user_id', userId).maybeSingle();
            const cleanTag = wallet?.username?.match(/^\[(.*?)\]/);
            if (!cleanTag) return await interaction.editReply('❌ Clearance error.');
            const { data: faction =} = await supabase.from('faction_registries').select('id, faction_name').eq('guild_id', guildId).eq('faction_tag', cleanTag).maybeSingle();
            const { data: records } = await supabase.from('faction_vault_audit_logs').select('operator_username, transaction_type, asset_amount, recorded_at').eq('faction_id', faction.id).order('recorded_at', { ascending: false }).limit(20);
            const auditEmbed = new EmbedBuilder().setColor('#9b59b6').setTitle(`🔱 LEDGER AUDIT`).setTimestamp();
            if (!records || records.length === 0) auditEmbed.setDescription('No historical banking logs filed.');
            else auditEmbed.setDescription(records.map(r => `• **${r.operator_username}**: \`${r.transaction_type}\` **${symbol}${r.asset_amount}**`).join('\n'));
            return await interaction.editReply({ embeds: [auditEmbed] });
        }
        if (subcommand === 'alliance') {
            const targetTag = interaction.options.getString('target-tag').toUpperCase().trim();
            const { data: faction } = await supabase.from('faction_registries').select('*').eq('guild_id', guildId).eq('leader_id', userId).maybeSingle();
            const { data: targetFaction } = await supabase.from('faction_registries').select('*').eq('guild_id', guildId).eq('faction_tag', targetTag).maybeSingle();
            await supabase.from('faction_coalitions').insert([{ guild_id: guildId, faction_a_id: faction.id, faction_b_id: targetFaction.id, is_active: true }]);
            return await interaction.editReply({ content: `🤝 **COALITION ACTIVE**.` });
        }
        if (subcommand === 'airdrop') {
            const targetCoords = interaction.options.getString('coords').toUpperCase().trim();
            const { data: faction } = await supabase.from('faction_registries').select('*').eq('guild_id', guildId).eq('leader_id', userId).maybeSingle();
            const bal = Number(faction.faction_vault_balance || 0);
            await supabase.from('faction_registries').update({ faction_vault_balance: bal - 45000 }).eq('id', faction.id);
            if (token && serverId) {
                await RconService.executeConsoleCommand(token, serverId, `broadcast WARZONE DROP: scheduled at grid ${targetCoords}!`);
                await RconService.executeConsoleCommand(token, serverId, `spawnairdrop warzone_munitions_crate random_user ${targetCoords}`);
            }
            return await interaction.editReply({ content: `🚀 **WARZONE DISPATCHED**.` });
        }
        if (subcommand === 'construct') {
            const { data: faction } = await supabase.from('faction_registries').select('*').eq('guild_id', guildId).eq('leader_id', userId).maybeSingle();
            const bal = Number(faction.faction_vault_balance || 0); const { data: profile } = await supabase.from('wallets').select('username').eq('guild_id', guildId).eq('user_id', userId).maybeSingle();
            await supabase.from('faction_registries').update({ faction_vault_balance: bal - 25000 }).eq('id', faction.id);
            if (token && serverId) await RconService.executeConsoleCommand(token, serverId, `spawncache_siege ${profile.username} tier3_siege_break_pack`);
            return await interaction.editReply({ content: `⚔️ **SIEGE BLUEPRINT COMPILED**.` });
        }
        if (subcommand === 'deposit' || subcommand === 'withdraw') {
            const amount = interaction.options.getInteger('amount');
            const { data: playerWallet } = await supabase.from('wallets').select('cash, username').eq('guild_id', guildId).eq('user_id', userId).maybeSingle();
            let { data: faction } = await supabase.from('faction_registries').select('*').eq('guild_id', guildId).eq('leader_id', userId).maybeSingle();
            const vRes = Number(faction?.faction_vault_balance || 0); const pCash = Number(playerWallet?.cash || 0);
            if (subcommand === 'deposit') {
                await supabase.from('wallets').update({ cash: pCash - amount }).eq('guild_id', guildId).eq('user_id', userId);
                await supabase.from('faction_registries').update({ faction_vault_balance: vRes + amount }).eq('id', faction.id);
                await supabase.from('faction_vault_audit_logs').insert([{ faction_id: faction.id, operator_username: playerWallet.username || 'Unit', transaction_type: 'DEPOSIT', asset_amount: amount }]);
                return await interaction.editReply({ content: `📥 **DEPOSIT SECURED**.` });
            }
            if (subcommand === 'withdraw') {
                await supabase.from('wallets').update({ cash: pCash + amount }).eq('guild_id', guildId).eq('user_id', userId);
                await supabase.from('faction_registries').update({ faction_vault_balance: vRes - amount }).eq('id', faction.id);
                await supabase.from('faction_vault_audit_logs').insert([{ faction_id: faction.id, operator_username: playerWallet.username || 'Leader', transaction_type: 'WITHDRAWAL', asset_amount: amount }]);
                return await interaction.editReply({ content: `📤 **WITHDRAWAL SECURED**.` });
            }
        }
        if (subcommand === 'tax') {
            const rate = interaction.options.getInteger('rate');
            const { data: faction } = await supabase.from('faction_registries').select('*').eq('guild_id', guildId).eq('leader_id', userId).maybeSingle();
            await supabase.from('faction_registries').update({ faction_tax_rate: rate }).eq('id', faction.id);
            return await interaction.editReply({ content: `💰 **TAX TUNED**.` });
        }
        if (subcommand === 'alerts') {
            const statusMode = interaction.options.getString('status');
            const shouldDisable = statusMode === 'disable';
            const { data: faction } = await supabase.from('faction_registries').select('*').eq('guild_id', guildId).eq('leader_id', userId).maybeSingle();
            await supabase.from('faction_registries').update({ raid_alert_pings_disabled: shouldDisable }).eq('id', faction.id);
            return await interaction.editReply({ content: `🔇 **ALERTS UPDATED.**` });
        }
        if (subcommand === 'register') {
            const tag = interaction.options.getString('tag').toUpperCase().trim();
            const name = interaction.options.getString('name').trim();
            const guild = interaction.guild; const role = await guild.roles.create({ name: `[${tag}] Member`, color: '#3498db' });
            await interaction.member.roles.add(role);
            const cat = await guild.channels.create({ name: '🔱 FACTION: ' + tag, type: ChannelType.GuildCategory });
            const txt = await guild.channels.create({ name: tag.toLowerCase() + '-hq', type: ChannelType.GuildText, parent: cat.id });
            const vc = await guild.channels.create({ name: '🔊 ' + tag + ' HQ VC', type: ChannelType.GuildVoice, parent: cat.id });
            await supabase.from('faction_registries').insert([{ guild_id: guildId, faction_tag: tag, faction_name: name, leader_id: userId, private_text_channel_id: txt.id, private_voice_channel_id: vc.id, associated_role_id: role.id }]);
            return await interaction.editReply({ content: `🛡️ **ALLIANCE PROVISION COMPLETE**.` });
        }
        if (subcommand === 'claim') {
            const targetSector = interaction.options.getString('sector').toUpperCase().trim();
            const { data: faction } = await supabase.from('faction_registries').select('*').eq('guild_id', guildId).eq('leader_id', userId).maybeSingle();
            await supabase.from('faction_registries').update({ claimed_territory_sector: targetSector }).eq('id', faction.id);
            return await interaction.editReply({ content: `📐 **BOUNDARIES EXPANDED.**` });
        }
    } catch (e) { console.error(e); await interaction.editReply('❌ System Sync Error.'); }
}
