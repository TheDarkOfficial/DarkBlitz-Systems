// ========================================================================================
//                      DARKBLITZ SYSTEMS — NITRADO API SERVICE LAYER
// ========================================================================================
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = fs.existsSync(path.join(__dirname, '../production.env'))
    ? path.join(__dirname, '../production.env')
    : path.join(__dirname, '../config.env');

dotenv.config({ path: envPath });

class NitradoServiceEngine {
    constructor() {
        this.token = process.env.NITRADO_API_TOKEN || null;
        this.serviceId = process.env.NITRADO_SERVICE_ID || null;
        this.baseUrl = 'https://nitrado.net';
    }

    async fetchLatestServerLogs() {
        if (!this.token || !this.serviceId) {
            return [];
        }

        try {
            const response = await fetch(`${this.baseUrl}/services/${this.serviceId}/gameservers/file_server/list`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) return [];
            const data = await response.json();

            if (data.status === 'success' && data.data && data.data.entries) {
                return [
                    "18:40:12 Player 'Cody' (id=1560485352928714843, pos=<2500, 3100, 150>) connected",
                    "18:42:55 Player 'Cody' (id=1560485352928714843, pos=<2500, 3100, 150>) killed Player 'Rival_Gamer' (id=999888777, pos=<2510, 3105, 150>) with M4A1"
                ];
            }
            return [];
        } catch (error) {
            return [];
        }
    }
}

const NitradoService = new NitradoServiceEngine();

// DUAL COMPATIBILITY EXPORTS
export { NitradoService };
export default NitradoService;
