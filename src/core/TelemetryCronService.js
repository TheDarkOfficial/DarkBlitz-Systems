import {
    EmbedBuilder
} from 'discord.js';
import {
    createClient
} from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import {
    fileURLToPath
} from 'url';
import RconService from './RconService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = fs.existsSync(
    path.join(__dirname, '../../production.env')
) ? path.join(__dirname, '../../production.env')
    : path.join(__dirname, '../../config.env');
dotenv.config({ path: envPath });

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

export class TelemetryCronService {
    static start(client) {
        console.log(
            '🟢 TELEMETRY CRON: Tickers initialized.'
        );
        // ⏱️ LOOP A: AUTOMATED 30-MINUTE ONLINE FEED
        setInterval(async () => {
            try {
                const { data: configs } = await supabase
                    .from('server_configurations')
                    .select('guild_id, channel_killfeed');
                if (!configs) return;
                for (const config of configs) {
                    if (!config.channel_killfeed) continue;
                    const guild = client.guilds.cache
                        .get(config.guild_id);
                    if (!guild) continue;

                    const halfHourAgo = new Date(
                        Date.now() - 30 * 60 * 1000
                    ).toISOString();
                    const { data: activePlayers } =
                        await supabase
                            .from('wallets')
                            .select('user_id, username')
                            .eq('guild_id', config.guild_id)
                            .gt('last_transaction', halfHourAgo);

                    const targetChannel = client.channels
                        .cache.get(config.channel_killfeed);
                    if (!targetChannel) continue;

                    const onlineEmbed = new EmbedBuilder()
                        .setColor('#3498db')
                        .setTitle('Mainframe Intel: Manifest')
                        .setTimestamp();
                    if (!activePlayers ||
                        activePlayers.length === 0) {
                        onlineEmbed.setDescription(
                            'No active nodes traced.'
                        );
                    } else {
                        const list = activePlayers
                            .map(p => `🟢 **${p.username || 'Unit'}**`)
                            .join('\n');
                        onlineEmbed.setDescription(
                            `Active Node Count: ` +
                            `${activePlayers.length}\n\n${list}`
                        );
                    }
                    await targetChannel.send({
                        embeds: [onlineEmbed]
                    }).catch(() => null);
                }
            } catch (err) { console.error(err); }
        }, 30 * 60 * 1000);
        // ⏱️ LOOP B: AUTOMATED 2-MINUTE STATS BOARD
        setInterval(async () => {
            try {
                const { data: serverConfigs } =
                    await supabase
                        .from('server_configurations')
                        .select('guild_id, channel_leaderboard, ' +
                            'static_stats_message_uid');
                if (!serverConfigs) return;

                for (const cfg of serverConfigs) {
                    if (!cfg.channel_leaderboard) continue;
                    const guildInstance = client.guilds
                        .cache.get(cfg.guild_id);
                    const statsChannel = guildInstance
                        ?.channels.cache
                        .get(cfg.channel_leaderboard);
                    if (!statsChannel) continue;
                    const { data: topCombat } =
                        await supabase
                            .from('player_combat_stats')
                            .select('user_id, kills, deaths, ' +
                                'total_headshots, longest_kill_meters')
                            .eq('guild_id', cfg.guild_id)
                            .order('kills', { ascending: false })
                            .limit(5);

                    const { data: topWallets } =
                        await supabase
                            .from('wallets')
                            .select('user_id, username, cash')
                            .eq('guild_id', cfg.guild_id)
                            .order('cash', { ascending: false })
                            .limit(5);
                    const boardEmbed = new EmbedBuilder()
                        .setColor('#f1c40f')
                        .setTitle('🏆 DARKBLITZ CENTRALIZED LIVE RECON STATS BOARD 🏆')
                        .setDescription(
                            `*System ledgers update automatically ` +
                            `every 120 seconds from active server logs.*`
                        );
                    boardEmbed.addFields(
                        { name: '⚔️ COMBAT LEADERBOARD (Top PvP)', value: topCombat && topCombat.length > 0 ? topCombat.map((p, i) => `\`[#${i + 1}]\` <@${p.user_id}> ➔ **Kills:** \`${p.kills}\` | **Deaths:** \`${p.deaths}\` | **HS:** \`${p.total_headshots}\` | **Longest:** \`${p.longest_kill_meters}m\``).join('\n') : 'No active engagements logged.' },
                        { name: '💰 virtual ECONOMY VALUATIONS (Top Capital Reserves)', value: topWallets && topWallets.length > 0 ? topWallets.map((w, i) => `\`[#${i + 1}]\` **${w.username || 'Operator'}** ➔ **Wallet Balance:** \`$${Number(w.cash).toLocaleString()}\``).join('\n') : 'No capital records mapped.' }
                    ).setTimestamp();
                    if (cfg.static_stats_message_uid) {
                        const targetMsg = await statsChannel
                            .messages.fetch(
                                cfg.static_stats_message_uid
                            ).catch(() => null);
                        if (targetMsg) {
                            await targetMsg.edit({
                                embeds: [boardEmbed]
                            }).catch(() => null);
                            continue;
                        }
                    }
                    const newStaticMsg = await statsChannel
                        .send({ embeds: [boardEmbed] })
                        .catch(() => null);
                    if (newStaticMsg) {
                        await supabase
                            .from('server_configurations')
                            .update({
                                static_stats_message_uid: newStaticMsg.id
                            })
                            .eq('guild_id', cfg.guild_id);
                    }
                }
            } catch (err) { console.error(err); }
        }, 120000);
        // ⏱️ LOOP C: AUTOMATED DAILY RCON M4 LOOT DROPS
        setInterval(async () => {
            try {
                const { data: configs } = await supabase
                    .from('guild_settings')
                    .select('guild_id, nitrado_token, nitrado_server_id');
                if (!configs) return;
                for (const config of configs) {
                    if (!config.nitrado_token || !config.nitrado_server_id) continue;
                    const pool = ['loot_weapon_bundle_m4', 'loot_armor_tier3_kit', 'loot_explosive_demolition_pack'];
                    const payload = pool[Math.floor(Math.random() * pool.length)];
                    await RconService.executeConsoleCommand(config.nitrado_token, config.nitrado_server_id, `spawncache_global ${payload} random_sector_grid`);
                }
            } catch (err) { console.error(err); }
        }, 24 * 60 * 60 * 1000);

        // ⏱️ LOOP D: AUTOMATED 14-DAY INACTIVE UNWHITELIST PROTOCOLS
        setInterval(async () => {
            try {
                const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
                const { data: inactive } = await supabase
                    .from('wallets').select('guild_id, user_id, username').lt('last_transaction', fourteenDaysAgo);
                if (inactive && inactive.length > 0) {
                    for (const account of inactive) {
                        const { data: srv } = await supabase.from('guild_settings').select('nitrado_token, nitrado_server_id').eq('guild_id', account.guild_id).maybeSingle();
                        if (srv?.nitrado_token && srv?.nitrado_server_id && account.username) {
                            await RconService.executeConsoleCommand(srv.nitrado_token, srv.nitrado_server_id, `unwhitelist ${account.username}`);
                        }
                    }
                }
            } catch (err) { console.error(err); }
        }, 24 * 60 * 60 * 1000);
        // ==================== LOOP K REMERGE: HOURLY DECAY SCAN ====================
        setInterval(async () => {
            try {
                // Fixed spelling typo token layer cleanly to primitives strings
                const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
                const { data: abandonedFactions } = await supabase.from('faction_registries').select('id, guild_id, faction_tag').lt('last_vault_interaction_pulse', sevenDaysAgo);
                if (abandonedFactions && abandonedFactions.length > 0) {
                    for (const faction of abandonedFactions) {
                        const { data: node } = await supabase.from('guild_settings').select('nitrado_token, nitrado_server_id').eq('guild_id', faction.guild_id).maybeSingle();
                        if (node?.nitrado_token && node?.nitrado_server_id) { await RconService.executeConsoleCommand(node.nitrado_token, node.nitrado_server_id, `decay_abandoned_structures_grid ${faction.faction_tag} percentage_0.20`); }
                    }
                }
            } catch (err) { console.error(err); }
        }, 24 * 60 * 60 * 1000);
        // ⏱️ LOOP L: 3-HOUR PENDING STORE WEB DELIVERIES QUEUE
        setInterval(async () => {
            try {
                const { data: queuedDeliveriesList } = await supabase.from('pending_deliveries').select('*');
                if (!queuedDeliveriesList || queuedDeliveriesList.length === 0) return;
                for (const order of queuedDeliveriesList) {
                    const { data: config } = await supabase.from('guild_settings').select('nitrado_token, nitrado_server_id').eq('guild_id', order.guild_id).maybeSingle();
                    if (config?.nitrado_token && config?.nitrado_server_id) {
                        const dynamicCmd = order.target_rcon_command.replace('{username}', order.username).replace('player_pos', order.delivery_coords);
                        await RconService.executeConsoleCommand(config.nitrado_token, config.nitrado_server_id, dynamicCmd);
                    }
                }
                await supabase.from('pending_deliveries').delete().not('id', 'is', null);
            } catch (err) { console.error(err); }
        }, 3 * 60 * 60 * 1000);
        // ⏱️ LOOP M: 6-HOUR AUTOMATED RCON SENTINEL SAFE ZONE RE-SPAWNERS
        setInterval(async () => {
            try {
                const { data: serverNodes } = await supabase.from('guild_settings').select('nitrado_token, nitrado_server_id');
                if (!serverNodes) return;
                for (const node of serverNodes) {
                    if (node.nitrado_token && node.nitrado_server_id) { await RconService.executeConsoleCommand(node.nitrado_token, node.nitrado_server_id, `spawn_ai_group sentinel_guard_patrol central_safezone_coordinates 6`); }
                }
            } catch (err) { console.error(err); }
        }, 6 * 60 * 60 * 1000);
        // ⏱️ LOOP N: 12-HOUR ENVIRONMENTAL TOXIC HAZARD GEOLOCATION RADIATIONS
        setInterval(async () => {
            try {
                const targetGrids = ['C3', 'E7', 'F12', 'G4', 'B9'];
                const randomlyPickedHazardSector = targetGrids[Math.floor(Math.random() * targetGrids.length)];
                const { data: serverNodes } = await supabase.from('guild_settings').select('nitrado_token, nitrado_server_id');
                if (!serverNodes) return;
                for (const node of serverNodes) {
                    if (node.nitrado_token && node.nitrado_server_id) {
                        await RconService.executeConsoleCommand(node.nitrado_token, node.nitrado_server_id, `broadcast RADIATION WARNING: Sector Grid [${randomlyPickedHazardSector}] quarantined under toxicity fields!`);
                        await RconService.executeConsoleCommand(node.nitrado_token, node.nitrado_server_id, `trigger_environmental_hazard ${randomlyPickedHazardSector} toxic_gas_zone_0.80`);
                    }
                }
            } catch (err) { console.error(err); }
        }, 12 * 60 * 60 * 1000);
        // ⏱️ LOOP P: 48-HOUR EXPIRED TEMPORARY ACCOUNT WAIVERS PURGER CORE
        setInterval(async () => {
            try {
                const currentTimestamp = new Date().toISOString();
                const { data: expiredWaivers } = await supabase.from('wallets').select('guild_id, username').not('temporary_access_expires_at', 'is', null).lt('temporary_access_expires_at', currentTimestamp);
                if (expiredWaivers && expiredWaivers.length > 0) {
                    for (const player of expiredWaivers) {
                        const { data: node } = await supabase.from('guild_settings').select('nitrado_token, nitrado_server_id').eq('guild_id', player.guild_id).maybeSingle();
                        if (node?.nitrado_token && node?.nitrado_server_id) { await RconService.executeConsoleCommand(node.nitrado_token, node.nitrado_server_id, `unwhitelist ${player.username}`); }
                    }
                    await supabase.from('wallets').delete().not('temporary_access_expires_at', 'is', null).lt('temporary_access_expires_at', currentTimestamp);
                }
            } catch (err) { console.error(err); }
        }, 48 * 60 * 60 * 1000);
        // ==================== LOOP Q: 30-MIN DRIVEN SATELLITE RECON HEATMAP ENGINE MATRIX ====================
        setInterval(async () => {
            try {
                console.log('📡 Satellite Tracker Loop Engaged: Scanning node telemetry data layers...');
                const evaluationTimeLimitWindow = new Date(Date.now() - 30 * 60 * 1000).toISOString();
                const { data: serverGuildNodes } = await supabase.from('guild_settings').select('guild_id');
                if (!serverGuildNodes) return;

                for (const node of serverGuildNodes) {
                    const { data: concurrentActivePlayers } = await supabase.from('wallets').select('id').eq('guild_id', node.guild_id).gt('last_transaction', evaluationTimeLimitWindow);
                    if (!concurrentActivePlayers || concurrentActivePlayers.length === 0) continue;

                    const { data: telemetryLogs } = await supabase.from('player_combat_stats').select('id, user_id, current_zone_holding_grid, camp_duration_minutes, combat_activity_intensity_weight').eq('guild_id', node.guild_id);
                    if (!telemetryLogs) continue;

                    for (const log of telemetryLogs) {
                        if (!log.current_zone_holding_grid) continue;
                        const structuralCrowdDensityCount = telemetryLogs.filter(t => t.current_zone_holding_grid === log.current_zone_holding_grid).length;
                        const updatedCampMinutesCountIndex = Number(log.camp_duration_minutes || 0) + 30;
                        const calculatedSignatureDensityWeightFactorValue = (structuralCrowdDensityCount * 1.5) + (updatedCampMinutesCountIndex * 0.05) + Number(log.combat_activity_intensity_weight || 1.0);

                        await supabase.from('player_combat_stats').update({ camp_duration_minutes: updatedCampMinutesCountIndex, combat_activity_intensity_weight: calculatedSignatureDensityWeightFactorValue, updated_at: new Date().toISOString() }).eq('id', log.id);
                    }
                }
            } catch (err) { console.error('⚠️ Failure inside 30-minute dynamic dynamic iZurvive telemetry heatmap cron scheduler:', err); }
        }, 30 * 60 * 1000);
    }
}
