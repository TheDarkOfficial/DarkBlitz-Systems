// ========================================================================================
//                      DARKBLITZ SYSTEMS — CLOUD DATABASE CONNECTION POOL
// ========================================================================================
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class DatabasePoolEngine {
    constructor() {
        this.poolInstance = null;
        this.activeConnectionsCount = 0;

        // Dynamically track path environments matching deployment states
        this.envPath = fs.existsSync(path.join(__dirname, '../../production.env'))
            ? path.join(__dirname, '../../production.env')
            : path.join(__dirname, '../../config.env');

        dotenv.config({ path: this.envPath });
    }

    /**
     * Retrieves or initializes the single operational connection instance pool to Supabase
     */
    acquirePool() {
        if (this.poolInstance) {
            this.activeConnectionsCount++;
            return this.poolInstance;
        }

        const url = process.env.SUPABASE_URL;
        const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

        if (!url || !key) {
            console.error("⚠️ DATABASE POOL ERROR: Connection credential secrets are completely missing.");
            return null;
        }

        console.log("⚡ DATABASE POOL: Initializing uncorrupted high-velocity cloud database channel cluster...");

        this.poolInstance = createClient(url, key, {
            auth: {
                persistSession: false,
                autoRefreshToken: false
            }
        });

        this.activeConnectionsCount = 1;
        console.log("✅ DATABASE POOL: Connection channel pool safely open and allocating tasks.");
        return this.poolInstance;
    }

    /**
     * Checks health status and active query capacity across the cloud database registry
     */
    async verifyPoolHealth() {
        const client = this.acquirePool();
        if (!client) return { status: "OFFLINE", error: "Missing environmental variables keys." };

        try {
            const { error } = await client.from('wallets').select('count', { count: 'exact', head: true });
            if (error) throw error;

            return {
                status: "HEALTHY",
                activeAllocations: this.activeConnectionsCount,
                timestamp: new Date().toISOString()
            };
        } catch (err) {
            console.error("❌ DATABASE POOL HEALTH FAULT:", err.message);
            return { status: "DEGRADED", error: err.message };
        }
    }

    /**
     * Fallback profile auto-generation layer grid
     */
    async getOrCreateUser(guildId, userId, username) {
        const client = this.acquirePool();
        try {
            let { data: profile, error } = await client
                .from('wallets')
                .select('*')
                .eq('guild_id', guildId)
                .eq('user_id', userId)
                .maybeSingle();

            if (!profile) {
                const { data: newProfile } = await client
                    .from('wallets')
                    .insert([{ guild_id: guildId, user_id: userId, username: `User_${username}`, cash: 500, bank: 0 }])
                    .select()
                    .single();
                return newProfile;
            }
            return profile;
        } catch (e) {
            return { guild_id: guildId, user_id: userId, username: username, cash: 500, bank: 0 };
        }
    }

    /**
     * Synchronizes and reads administrative tier rank clearings dynamically
     */
    async synchronizeUserRank(guildId, member) {
        if (member.id === member.guild.ownerId) return 'Owner';
        if (member.permissions.has('Administrator')) return 'Admin';
        return 'Player';
    }

    /**
     * Decrements the active utilization counter cleanly
     */
    releaseConnection() {
        if (this.activeConnectionsCount > 0) {
            this.activeConnectionsCount--;
        }
        if (this.activeConnectionsCount === 0) {
            this.poolInstance = null;
            console.log("⬜ DATABASE POOL: Core connection pool references closed cleanly to clear runtime cache paths.");
        }
    }
}

// Instantiate the single operational engine object
const instance = new DatabasePoolEngine();

// EXPORT EXPLICIT MODULE INSTANCE TO FIX BLANK PATTERNS
export { instance as DatabasePool };
export default instance;
