import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = fs.existsSync(path.join(__dirname, '../../production.env'))
    ? path.join(__dirname, '../../production.env')
    : path.join(__dirname, '../../config.env');

dotenv.config({ path: envPath });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

export class SyncEngine {
    static initialize() {
        console.log('🟢 CROSS-SERVER SYNC ENGINE: Multi-world ledger state pipelines active.');
    }
    static async syncProfileAcrossCluster(guildId, userId, accountDataPayload) {
        try {
            if (!guildId || !userId || !accountDataPayload) return false;

            const updatedBalances = {
                cash: Number(accountDataPayload.cash || 0),
                bank: Number(accountDataPayload.bank || 0),
                last_transaction: new Date().toISOString()
            };

            const { error } = await supabase
                .from('wallets')
                .update(updatedBalances)
                .eq('guild_id', guildId)
                .eq('user_id', userId);

            if (error) throw error;
            console.log(`📡 Cluster Sync Success: Synchronized profile tokens for user ${userId} across all grid nodes.`);
            return true;
        } catch (err) {
            console.error('❌ Sync Engine Exception Caught during cluster broadcast:', err);
            return false;
        }
    }
}

export default SyncEngine;
