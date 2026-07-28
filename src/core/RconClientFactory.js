// ========================================================================================
//                      DARKBLITZ SYSTEMS — RCON CLIENT FACTORY NODE
// ========================================================================================
const net = require('net');

class RconClientFactory {
    /**
     * Spawns an authenticated raw socket connection thread straight to a remote game node
     */
    static createClient(host, port, password) {
        return new Promise((resolve, reject) => {
            if (!host || !port || !password) {
                return reject(new Error("❌ FACTORY BLOCK: Incomplete connection parameters specified."));
            }

            console.log(`🔌 FACTORY: Initializing network socket stream to ${host}:${port}...`);
            const socket = net.createConnection({ host: host, port: parseInt(port) }, () => {
                console.log("🟩 SOCKET: Network tunnel open. Transmitting authentication challenge signature...");

                // Formulate raw source engine RCON authentication packet structure trace
                // Packet format: [Size (Int), ID (Int), Type (Int 3 for Auth), Body (String), Null Terminating Bytes]
                const passwordBuffer = Buffer.from(password, 'utf8');
                const packetSize = passwordBuffer.length + 10;
                const authPacket = Buffer.alloc(packetSize + 4);

                authPacket.writeInt32LE(packetSize, 0);       // Packet Size Indicator
                authPacket.writeInt32LE(999, 4);              // Request ID Trace
                authPacket.writeInt32LE(3, 8);                // Server Command Type 3: AUTH
                passwordBuffer.copy(authPacket, 12);          // Inject raw string byte metrics

                socket.write(authPacket);
            });

            socket.on('data', (data) => {
                // Parse response packet type confirmation from running game node
                if (data.length >= 12) {
                    const responseType = data.readInt32LE(8);
                    if (responseType === 2 || responseType === 0) {
                        console.log("✅ AUTH SUCCESS: Remote socket console line authenticated successfully.");
                        resolve(socket);
                    }
                }
            });

            socket.on('error', (err) => {
                console.error("❌ SOCKET EXCEPTION: Command connection channel dropped:", err.message);
                reject(err);
            });

            // Set an explicit connection safety timeout matrix constraint of 10 seconds
            socket.setTimeout(10000, () => {
                socket.destroy();
                reject(new Error("⏳ SOCKET TIMEOUT: Server node failed to pass auth packet handshake."));
            });
        });
    }
}

module.exports = RconClientFactory;
