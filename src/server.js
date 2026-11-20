import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = fs.existsSync(path.join(__dirname, '../production.env'))
    ? path.join(__dirname, '../production.env') : path.join(__dirname, '../config.env');
dotenv.config({ path: envPath });

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder');
const app = express();
const PORT = process.env.PORT || 3000;
const supabase = createClient(
    process.env.SUPABASE_URL || 'https://supabase.co',
    process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder_key'
);

app.use(cors({ origin: '*' }));
export let discordClientReference = null;

app.post('/api/billing/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
    const sig = req.headers['stripe-signature'];
    let event;
    try {
        event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    } catch (err) {
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === 'checkout.session.completed') {
        const session = event.data.object;
        const tierId = session.metadata?.tierId || 'standard';
        const userId = session.metadata?.userId || null;
        const guildId = session.metadata?.guildId || null;
        const extraServers = parseInt(session.metadata?.extra_servers_count || '0', 10);
        const baseServers = tierId.includes('elite') ? 3 : 1;
        const totalAllowedServers = baseServers + extraServers;

        if (userId) {
            await supabase
                .from('wallets')
                .update({
                    active_tier: tierId,
                    premium_slots: true,
                    max_server_quota: totalAllowedServers
                })
                .eq('user_id', userId);

            if (discordClientReference && guildId) {
                try {
                    const guild = discordClientReference.guilds.cache.get(guildId);
                    const member = await guild?.members.fetch(userId).catch(() => null);
                    if (member) {
                        const name = `DarkBlitz ${tierId.toUpperCase()}`;
                        let role = guild.roles.cache.find(r => r.name === name);
                        if (!role) role = await guild.roles.create({ name: name, color: '#f1c40f', reason: 'Stripe sync.' });
                        await member.roles.add(role);
                    }
                } catch (e) {
                    console.error(e);
                }
            }
        }
    }
    res.json({ received: true });
});
app.use(express.json());
app.get('/api/health', (req, res) => res.status(200).json({ status: "ONLINE", timestamp: new Date().toISOString() }));

app.get('/api/telemetry/heatmap/:guildId', async (req, res) => {
    try {
        const { guildId } = req.params;
        const dynamicTimeBoundary = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();

        const { data: spatialLogs, error } = await supabase
            .from('player_combat_stats')
            .select('user_id, last_kill_coords, combat_activity_intensity_weight')
            .eq('guild_id', guildId)
            .gt('updated_at', dynamicTimeBoundary);

        if (error) throw error;

        const dynamicHeatMapMatrix = spatialLogs
            .filter(log => log.last_kill_coords)
            .map(log => ({
                coordinate_vector: log.last_kill_coords,
                activity_density_weight: Number(log.combat_activity_intensity_weight || 1.0),
                is_active_engagement_zone: Number(log.combat_activity_intensity_weight || 0) > 3
            }));

        return res.status(200).json({ success: true, server_node: guildId, payload: { heatmap_coordinate_density: dynamicHeatMapMatrix } });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Internal Spatial Heatmap Extraction Web Endpoint Failure.' });
    }
});

app.get('/api/telemetry/ledger/:guildId', async (req, res) => {
    try {
        const { guildId } = req.params;
        const { data: wallets, error } = await supabase.from('wallets').select('user_id, username, cash, bank, linked_steam_id, linked_xbox_id, linked_psn_id').eq('guild_id', guildId);
        if (error) throw error;
        const payload = wallets.map(p => {
            let net = 'GRID'; let token = p.user_id;
            if (p.linked_steam_id) { net = 'PC'; token = p.linked_steam_id; }
            return { discord_id: p.user_id, operator_tag: p.username || 'Unit', pockets_cash: Number(p.cash || 0), vault_reserves: Number(p.bank || 0), platform_network: net, hardware_fingerprint: token };
        });
        return res.status(200).json({ success: true, server_node: guildId, data: payload });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Database Error.' });
    }
});

app.get('/api/telemetry/combat/:guildId', async (req, res) => {
    try {
        const { guildId } = req.params;
        const { data: stats, error } = await supabase.from('player_combat_stats').select('user_id, kills, zombie_kills, longest_kill_meters').eq('guild_id', guildId).order('kills', { ascending: false });
        if (error) throw error;
        return res.status(200).json({ success: true, server_node: guildId, metrics: stats });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Failure.' });
    }
});
app.get('/api/telemetry/leaderboard/:guildId', async (req, res) => {
    try {
        const { guildId } = req.params;
        const { data: w } = await supabase.from('wallets').select('user_id, username, cash').eq('guild_id', guildId).order('cash', { ascending: false }).limit(5);
        const { data: c } = await supabase.from('player_combat_stats').select('user_id, kills, longest_kill_meters').eq('guild_id', guildId).order('kills', { ascending: false }).limit(5);
        return res.status(200).json({ success: true, server_node: guildId, payload: { top_capital_wealth: w, top_combat_casualties: c } });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Error.' });
    }
});

app.get('/api/telemetry/player/:userId/card', async (req, res) => {
    try {
        const { userId } = req.params;
        const { data: wallet } = await supabase.from('wallets').select('username, cash, bank').eq('user_id', userId).maybeSingle();
        const { data: combat } = await supabase.from('player_combat_stats').select('kills, deaths, zombie_kills').eq('user_id', userId).maybeSingle();
        const k = Number(combat?.kills || 0); const d = Number(combat?.deaths || 1); const kd = (k / (d === 0 ? 1 : d)).toFixed(2);
        return res.status(200).json({ success: true, player_uid: userId, card_metrics: { gamertag_identity: wallet?.username || 'Unit', kill_death_ratio: kd, total_player_casualties: k, zombie_exterminations: Number(combat?.zombie_kills || 0), pocket_funds: Number(wallet?.cash || 0), vault_reserves: Number(wallet?.bank || 0) } });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Error.' });
    }
});

app.post('/api/telemetry/inject-cash', async (req, res) => {
    try {
        const { guildId, targetUserId, bonusRewardAmount } = req.body;
        const { data: activeWallet } = await supabase.from('wallets').select('cash').eq('guild_id', guildId).eq('user_id', targetUserId).maybeSingle();
        await supabase.from('wallets').update({ cash: Number(activeWallet?.cash || 0) + Number(bonusRewardAmount), last_transaction: new Date().toISOString() }).eq('guild_id', guildId).eq('user_id', targetUserId);
        return res.status(200).json({ success: true, status: 'CREDITED' });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Error.' });
    }
});

app.get('/api/telemetry/faction-board/:guildId', async (req, res) => {
    try {
        const { guildId } = req.params;
        const { data: activeFactionsRanked, error } = await supabase.from('faction_registries').select('faction_tag, faction_name, faction_vault_balance, leader_id').eq('guild_id', guildId).order('faction_vault_balance', { ascending: false }).limit(10);
        if (error) throw error;
        return res.status(200).json({ success: true, server_node: guildId, payload: { top_ranked_alliances: activeFactionsRanked } });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Error.' });
    }
});
app.get('/api/telemetry/war-ledger/:guildId', async (req, res) => {
    try {
        const { guildId } = req.params;
        const { data: liveConflictDeclarations, error } = await supabase.from('bounty_contracts').select('target_id, contract_pool, created_at').eq('guild_id', guildId).eq('is_active', true).like('target_id', 'CLAN_%');
        if (error) throw error;
        const dynamicWarSectorsPayload = liveConflictDeclarations.map(war => ({ contested_clan_target: war.target_id.replace('CLAN_', ''), funding_war_chest_reserves: war.contract_pool, declaration_timestamp: war.created_at, vulnerability_window_opens: new Date(new Date(war.created_at).getTime() + 24 * 60 * 60 * 1000).toISOString() }));
        return res.status(200).json({ success: true, server_node: guildId, active_wartime_declarations: dynamicWarSectorsPayload });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Error.' });
    }
});

app.get('/api/telemetry/bounties/:guildId', async (req, res) => {
    try {
        const { guildId } = req.params;
        const { data: activeHitlistContracts, error } = await supabase.from('bounty_contracts').select('target_id, contract_pool, created_at').eq('guild_id', guildId).eq('is_active', true);
        if (error) throw error;
        return res.status(200).json({ success: true, server_node: guildId, active_hitlist_manifest: activeHitlistContracts });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Error.' });
    }
});

app.get('/api/telemetry/zones/:guildId', async (req, res) => {
    try {
        const { guildId } = req.params;
        const { data: spatialZonesArray, error } = await supabase.from('server_zones').select('zone_name, zone_type, zone_coords, bounding_radius').eq('guild_id', guildId);
        if (error) throw error;
        return res.status(200).json({ success: true, server_node: guildId, active_map_sectors: spatialZonesArray });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Error.' });
    }
});

app.get('/api/telemetry/raw-ledger/:guildId/export', async (req, res) => {
    try {
        const { guildId } = req.params;
        const { data: rows, error } = await supabase.from('wallets').select('user_id, username, cash, bank, last_transaction').eq('guild_id', guildId);
        if (error) throw error;
        const matrix = rows.map(r => ({ raw_discord_uid: r.user_id, verified_gamertag: r.username || 'Unit', pocket_reserves: Number(r.cash || 0), vault_reserves: Number(r.bank || 0), last_activity_pulse: r.last_transaction || 'CLEAR' }));
        return res.status(200).json({ success: true, timestamp: new Date().toISOString(), server_node: guildId, export_payload: matrix });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Error.' });
    }
});

app.post('/api/billing/checkout', async (req, res) => {
    try {
        const { tierId, price, successUrl, cancelUrl, guildId, userId, extraServersCount } = req.body;
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [{ price_data: { currency: 'usd', product_data: { name: `DarkBlitz ${tierId.toUpperCase()}` }, unit_amount: price, recurring: tierId.includes('yr') || tierId.includes('annual') ? { interval: 'year' } : { interval: 'month' } }, quantity: 1 }],
            mode: 'subscription',
            metadata: {
                tierId: tierId,
                userId: userId || 'unlinked_customer',
                guildId: guildId || '',
                extra_servers_count: String(extraServersCount || 0)
            },
            success_url: successUrl,
            cancel_url: cancelUrl,
        });
        return res.status(200).json({ success: true, url: session.url });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Checkout session creation error." });
    }
});

export const BillingServer = {
    initialize: function(client) {
        if (client) discordClientReference = client;
        app.listen(PORT, () => console.log(`🛰️ RUNTIME EXPRESS SERVER ACTIVE ON PORT: ${PORT}`));
    }
};
export default BillingServer;
