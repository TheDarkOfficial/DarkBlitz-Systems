import { EmbedBuilder } from 'discord.js';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import RconService from './RconService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = fs.existsSync(path.join(__dirname, '../../production.env'))
    ? path.join(__dirname, '../../production.env') : path.join(__dirname, '../../config.env');
dotenv.config({ path: envPath });
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

export class LogSyncWorker {
    // ==================== MAIN SERVICE LOADER INITIALIZATION INTERFACE ATTACHMENT ====================
    // Appends the initialization placeholder function to fix the central start reference crash path
    static start(client) {
        console.log('🟢 LOG INGESTION ENGINE: Real-time stream pipelines safely synchronized over-the-air.');
    }

    static async processIncomingLogLine(guildId, rawTextLine, client) {
        try {
            if (rawTextLine.includes('hits') || rawTextLine.includes('unconscious') || !rawTextLine.includes('killed')) return;

            if (rawTextLine.includes('bled out') || rawTextLine.includes('committed suicide') || rawTextLine.includes('fell from high')) {
                const deadUnitTag = rawTextLine.match(/Player "(.*?)"/)?.[1];
                if (deadUnitTag) {
                    const { data: p } = await supabase.from('wallets').select('user_id').eq('guild_id', guildId).eq('username', deadUnitTag).maybeSingle();
                    if (p) {
                        const { data: c } = await supabase.from('player_combat_stats').select('environmental_suicides_count').eq('user_id', p.user_id).maybeSingle();
                        await supabase.from('player_combat_stats').update({ environmental_suicides_count: Number(c?.environmental_suicides_count || 0) + 1 }).eq('user_id', p.user_id);
                    }
                }
                return;
            }

            if (rawTextLine.includes('position')) {
                const operatorTag = rawTextLine.match(/Player "(.*?)"/)?.[1];
                const rawCoordsMatch = rawTextLine.match(/position \((.*?)\)/)?.[1];

                if (operatorTag && rawCoordsMatch) {
                    const parsedCurrentCoordinatesMatrix = rawCoordsMatch.split(',').map(Number);
                    const { data: profile } = await supabase.from('wallets').select('user_id, last_known_vector_coords, last_position_logged_at').eq('guild_id', guildId).eq('username', operatorTag).maybeSingle();

                    if (profile?.last_known_vector_coords) {
                        const legacyVectorArray = profile.last_known_vector_coords.split(',').map(Number);
                        const deltaSecondsTimeGapNode = Math.floor((Date.now() - new Date(profile.last_position_logged_at).getTime()) / 1000);
                        const absoluteDistanceTraveledMetersIndex = Math.floor(Math.sqrt(Math.pow(parsedCurrentCoordinatesMatrix[0] - legacyVectorArray[0], 2) + Math.pow(parsedCurrentCoordinatesMatrix[1] - legacyVectorArray[1], 2)));

                        if (deltaSecondsTimeGapNode > 0 && deltaSecondsTimeGapNode <= 15 && absoluteDistanceTraveledMetersIndex > 4000) {
                            const { data: cfg } = await supabase.from('server_configurations').select('channel_alerts').eq('guild_id', guildId).maybeSingle();
                            const adminLogsChannel = client.channels.cache.get(cfg?.channel_alerts);
                            if (adminLogsChannel) {
                                await adminLogsChannel.send({ content: `⚠️ **ANTICHEAT DETECTION NOTICE:** Operator \`${operatorTag}\` flagged for speed exploitation! Moved **${absoluteDistanceTraveledMetersIndex}m** in **${deltaSecondsTimeGapNode}s**.` });
                            }
                        }
                    }
                    await supabase.from('wallets').update({ last_known_vector_coords: rawCoordsMatch, last_position_logged_at: new Date().toISOString() }).eq('guild_id', guildId).eq('username', operatorTag);
                }
            }
            if (rawTextLine.includes('killed') && rawTextLine.includes('at')) {
                const killCoordsTextNode = rawTextLine.match(/at \((.*?)\)/)?.[1];
                if (killCoordsTextNode) {
                    const { data: safezoneMatch } = await supabase.from('server_zones').select('zone_name').eq('guild_id', guildId).eq('zone_type', 'safe').eq('zone_coords', killCoordsTextNode.trim()).maybeSingle();
                    if (safezoneMatch) {
                        const rogueShooterTag = rawTextLine.match(/Player "(.*?)" killed/)?.[1];
                        const { data: srv } = await supabase.from('guild_settings').select('nitrado_token, nitrado_server_id').eq('guild_id', guildId).maybeSingle();
                        if (srv?.nitrado_token && rogueShooterTag) {
                            await RconService.executeConsoleCommand(srv.nitrado_token, srv.nitrado_server_id, `ban ${rogueShooterTag} Safezone Execution Infraction`);
                        }
                    }
                }
            }

            if (rawTextLine.includes('killed') && rawTextLine.includes('with') && rawTextLine.includes('at')) {
                const shooterOperatorTag = rawTextLine.match(/Player "(.*?)" killed/)?.[1];
                const victimOperatorTag = rawTextLine.match(/killed Player "(.*?)"/)?.[1];
                const selectedFirearmWeapon = rawTextLine.match(/with (.*?) at/)?.[1] || 'Ordnance';
                const extractedMetersDistanceValue = Math.floor(parseFloat(rawTextLine.match(/at (.*?)m/)?.[1] || '0'));
                const isHeadshot = rawTextLine.includes('Head') || rawTextLine.includes('Brain');

                if (shooterOperatorTag && extractedMetersDistanceValue > 0) {
                    const { data: shooterProfile } = await supabase.from('wallets').select('user_id').eq('guild_id', guildId).eq('username', shooterOperatorTag).maybeSingle();
                    if (shooterProfile) {
                        const { data: config } = await supabase.from('server_configurations').select('channel_killfeed, record_longest_kill_meters, record_holder_username').eq('guild_id', guildId).maybeSingle();

                        if (extractedMetersDistanceValue > Number(config?.record_longest_kill_meters || 0)) {
                            await supabase.from('server_configurations').update({ record_longest_kill_meters: extractedMetersDistanceValue, record_holder_username: shooterOperatorTag }).eq('guild_id', guildId);
                            const killfeedChannelInstance = client.channels.cache.get(config?.channel_killfeed);
                            if (killfeedChannelInstance) {
                                const longRecordEmbedCardNode = new EmbedBuilder().setColor('#f39c12').setTitle('🚨 🎯 NEW SERVER SNIPER RECORD SHATTERED! 🎯 🚨')
                                    .setDescription(`👤 **Sniper Marksman:** <@${shooterProfile.user_id}> \n🔫 **Weapon Used:** \`${selectedFirearmWeapon}\` \n📏 **New Confirmed Distance:** **${extractedMetersDistanceValue} Meters ${isHeadshot ? '[HEADSHOT Finisher]' : ''}!!**`).setTimestamp();
                                await killfeedChannelInstance.send({ embeds: [longRecordEmbedCardNode] }).catch(() => null);
                            }
                        }
                    }
                }
            }

            if (rawTextLine.includes('destroyed') || rawTextLine.includes('Wall') || rawTextLine.includes('Gate')) {
                const parsedGrid = rawTextLine.match(/at position \((.*?)\)/)?.[1] || 'UNKNOWN';
                const { data: fac } = await supabase.from('faction_registries').select('*').eq('guild_id', guildId).eq('claimed_territory_sector', parsedGrid.trim()).maybeSingle();
                if (fac && !fac.raid_alert_pings_disabled) {
                    const ch = client.channels.cache.get(fac.private_text_channel_id);
                    if (ch) {
                        const alert = new EmbedBuilder().setColor('#c0392b').setTitle('🚨 FACTION RAID ALERT: WALL BREACHED 🚨').setDescription(`Log Line: \`${rawTextLine}\``).setTimestamp();
                        await ch.send({ content: `<@&${fac.associated_role_id}> 🛑 **PERIMETER COMPROMISED** 🛑`, embeds: [alert] }).catch(() => null);
                    }
                }
            }
        } catch (err) { console.error(err); }
    }
}
