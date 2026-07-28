// ========================================================================================
//                      DARKBLITZ SYSTEMS — CLOUD DATABASE CONTROLLER
// ========================================================================================
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Self-healing environment routing matrix
const envPath = fs.existsSync(path.join(__dirname, '../production.env'))
    ? path.join(__dirname, '../production.env')
    : path.join(__dirname, '../config.env');

dotenv.config({ path: envPath });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error("⚠️ DATABASE CORE WARNING: Env parameters failed to map. Retrying local baseline lookups...");
}

const supabase = (supabaseUrl && supabaseKey) ? createClient(supabaseUrl, supabaseKey) : null;

export const database = {
    getWallet: async function(userId) {
        if (!supabase) {
            return { user_id: userId, cash: 500.00, bank: 0.00, last_daily: null, inventory: [] };
        }
        try {
            let { data: wallet, error } = await supabase.from('wallets').select('*').eq('user_id', userId).single();
            if (error && error.code === 'PGRST116') {
                const { data: newWallet } = await supabase.from('wallets').insert([{ user_id: userId, cash: 500.00, bank: 0.00, last_daily: null, inventory: [] }]).select('*').single();
                return newWallet;
            }
            return wallet;
        } catch (error) {
            return { user_id: userId, cash: 500.00, bank: 0.00, last_daily: null, inventory: [] };
        }
    },

    updateBalance: async function(userId, type, amount) {
        if (!supabase) return false;
        try {
            const wallet = await this.getWallet(userId);
            const targetField = type === 'cash' ? 'cash' : 'bank';
            const updatedBalance = Number(wallet[targetField]) + Number(amount);
            await supabase.from('wallets').update({ [targetField]: updatedBalance }).eq('user_id', userId);
            return true;
        } catch (error) {
            return false;
        }
    }
};

export default database;
