// ========================================================================================
//                      DARKBLITZ SYSTEMS — HIGH-VELOCITY LOG PARSER CORE
// ========================================================================================

class LogParser {
    /**
     * Analyze a single incoming text stream line to extract structural event metrics
     */
    static parseLine(line) {
        if (!line || line.trim() === '') return null;

        // Pattern A: Match standard player-vs-player kill log signatures
        const pvpRegex = /([\d:]+)\s+Player\s+'([^']+)'\s*\(id=([^,)]+)(?:,\s*pos=<([^>]+)>)?\)\s+killed\s+Player\s+'([^']+)'\s*\(id=([^,)]+)(?:,\s*pos=<([^>]+)>)?\)\s+with\s+(.+)/i;
        const pvpMatch = line.match(pvpRegex);

        if (pvpMatch) {
            return {
                type: 'KILL',
                timestamp: pvpMatch[1],
                killerName: pvpMatch[2],
                killerId: pvpMatch[3],
                killerPos: pvpMatch[4] ? this.parseCoordinates(pvpMatch[4]) : null,
                victimName: pvpMatch[5],
                victimId: pvpMatch[6],
                victimPos: pvpMatch[7] ? this.parseCoordinates(pvpMatch[7]) : null,
                weapon: pvpMatch[8].trim()
            };
        }

        // Pattern B: Match basic connection join/leave system tracking vectors
        const joinRegex = /([\d:]+)\s+Player\s+'([^']+)'\s*\(id=([^)]+)\)\s+connected/i;
        const joinMatch = line.match(joinRegex);
        if (joinMatch) {
            return {
                type: 'CONNECT',
                timestamp: joinMatch[1],
                playerName: joinMatch[2],
                playerId: joinMatch[3]
            };
        }

        return null;
    }

    /**
     * Decodes local coordinate strings into a structural numerical index mapping array
     */
    static parseCoordinates(posStr) {
        try {
            const parts = posStr.split(',').map(num => parseFloat(num.trim()));
            if (parts.length >= 2 && !parts.some(isNaN)) {
                return {
                    x: parts[0],
                    y: parts[1],
                    z: parts[2] || 0
                };
            }
        } catch (e) {
            console.error("❌ Failed to parse positional telemetry vectors:", e);
        }
        return null;
    }

    /**
     * Performs geometry radius collision mapping to evaluate if coordinates sit inside an active zone boundary vector
     */
    static isInsideRadius(posA, posB, radius) {
        if (!posA || !posB) return false;
        const dx = posA.x - posB.x;
        const dy = posA.y - posB.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance <= radius;
    }
}

export default LogParser;
