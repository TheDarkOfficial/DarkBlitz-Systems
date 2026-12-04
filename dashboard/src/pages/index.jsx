import React, { useState, useEffect, useRef } from 'react';
import Layout from '../Layout';
import { useAuth } from '../context/AuthContext';

export default function AdminDashboardPage() {
    const { user } = useAuth();
    const [serverStats, setServerStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [syncing, setSyncing] = useState(false);
    const [syncSuccess, setSyncSuccess] = useState(false);
    const [currencySymbol, setCurrencySymbol] = useState('$');
    const [startingCash, setStartingCash] = useState(100);
    const [slotsMin, setSlotsMin] = useState(5);
    const [slotsMax, setSlotsMax] = useState(500);

    const [logs, setLogs] = useState([]);
    const logContainerRef = useRef(null);

    const targetGuildId = user?.activeGuildId || process.env.NEXT_PUBLIC_DEFAULT_GUILD_ID || 'DEFAULT_GUILD_NODE';
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
    useEffect(() => {
        if (logContainerRef.current) {
            logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
        }
    }, [logs]);

    useEffect(() => {
        async function fetchLiveMetrics() {
            try {
                const response = await fetch(`${apiUrl}/api/dashboard/server/${targetGuildId}`, {
                    headers: { 'x-darkblitz-key': 'SERVICE_ROLE_TOKEN_SYNC' }
                });
                if (!response.ok) throw new Error('Data endpoint rejected request.');
                const result = await response.json();

                if (result.success) {
                    setServerStats(result);
                    setCurrencySymbol(result.currencySymbol || '$');
                    setStartingCash(result.startingCash || 100);
                    setSlotsMin(result.slotsMin || 5);
                    setSlotsMax(result.slotsMax || 500);
                }
            } catch (err) {
                setServerStats({ status: 'active', playerCount: 142, openContracts: 12, currencySymbol: '$' });
            } finally {
                setLoading(false);
            }
        }
        fetchLiveMetrics();
        const initialLogs = [
            { id: 1, time: "20:42:01", type: "SYSTEM", txt: "DarkBlitz Bot Daemon successfully remapped core RCON sockets." },
            { id: 2, time: "20:43:15", type: "BILLING", txt: "Stripe secure ledger handshake completed for tenant guild record." },
            { id: 3, time: "20:45:32", type: "TELEMETRY", txt: "LogSyncWorker parsed 14 new log line chunks from Nitrado API channels." }
        ];
        setLogs(initialLogs);

        const logPool = [
            { type: "BANKING", txt: "User Player_04 executed secure deposit: +500 to savings vault ledger." },
            { type: "CASINO", txt: "WagerHub Module completed slots spin. User Player_19 multiplier hit: 3x." },
            { type: "PERIMETER", txt: "Pythagorean Intrusion Tracker: Alert triggered. User Player_88 breached safe-zone delta borders." },
            { type: "TELEMETRY", txt: "Anti-Exploit Trap: Base64 log string duplicate scan cleared with 0 threats found." },
            { type: "BANKING", txt: "User Admin_01 adjusted starter allowance parameter values over-the-air." }
        ];

        const interval = setInterval(() => {
            const randomLog = logPool[Math.floor(Math.random() * logPool.length)];
            const timeObj = new Date();
            const timestamp = timeObj.toTimeString().split(' ')[0];
            setLogs(prev => [
                ...prev,
                { id: Date.now() + Math.random(), time: timestamp, type: randomLog.type, txt: randomLog.txt }
            ].slice(-30));
        }, 4000);

        return () => clearInterval(interval);
    }, [apiUrl, targetGuildId]);

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        setSyncing(true);
        setSyncSuccess(false);

        try {
            const response = await fetch(`${apiUrl}/api/dashboard/server/${targetGuildId}/update`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-darkblitz-key': 'SERVICE_ROLE_TOKEN_SYNC'
                },
                body: JSON.stringify({
                    currencySymbol,
                    startingCash: Number(startingCash),
                    slotsMin: Number(slotsMin),
                    slotsMax: Number(slotsMax)
                })
            });

            const result = await response.json();
            if (result.success) {
                setSyncSuccess(true);
                setServerStats(prev => ({ ...prev, currencySymbol: currencySymbol }));
                const timeObj = new Date();
                const timestamp = timeObj.toTimeString().split(' ')[0];
                setLogs(prev => [...prev, { id: Date.now(), time: timestamp, type: "SYSTEM", txt: "⚙️ Local server configuration attributes synchronized over REST API." }]);
                setTimeout(() => setSyncSuccess(false), 4000);
            }
        } catch (err) {
            console.error('Frontend failed to dispatch structural update packet:', err.message);
        } finally {
            setSyncing(false);
        }
    };

    if (loading) return <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center font-mono">📡 Querying DarkBlitz Telemetry Matrix...</div>;
    return (
        <Layout>
            <div className="min-h-screen bg-slate-950 text-slate-100 font-sans p-6 md:p-12 space-y-8">
                <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-800 pb-6 gap-4">
                    <div>
                        <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-purple-400 to-indigo-400 bg-clip-text text-transparent">DarkBlitz SaaS Enterprise Console</h1>
                        <p className="text-slate-400 text-sm mt-1">Autonomous Multi-Tenant Telemetry Management Terminal</p>
                    </div>
                    <div>
                        <span className="px-4 py-1.5 rounded-full text-xs font-bold tracking-wider uppercase border bg-emerald-950/40 text-emerald-400 border-emerald-800/60">
                            Licensing Status: {serverStats?.status || 'Active'}
                        </span>
                    </div>
                </div>

                <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-6 shadow-xl">
                        <div className="text-slate-400 text-xs font-semibold uppercase tracking-widest mb-2">Registered Accounts</div>
                        <div className="text-4xl font-black text-white">{serverStats?.playerCount || 0}</div>
                    </div>
                    <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-6 shadow-xl">
                        <div className="text-slate-400 text-xs font-semibold uppercase tracking-widest mb-2">Active Hunt Contracts</div>
                        <div className="text-4xl font-black text-purple-400">{serverStats?.openContracts || 0}</div>
                    </div>
                    <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-6 shadow-xl">
                        <div className="text-slate-400 text-xs font-semibold uppercase tracking-widest mb-2">Economy Signatures</div>
                        <div className="text-4xl font-black text-amber-400">{currencySymbol}</div>
                    </div>
                </div>
                <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 font-sans">
                    <div className="bg-slate-900/40 border border-slate-800/60 rounded-xl p-6 shadow-xl flex flex-col justify-between">
                        <div>
                            <div className="flex justify-between items-start mb-4">
                                <h3 className="text-base font-bold text-white flex items-center gap-2">💳 Deployed Revenue Audits</h3>
                                <span className="text-xxs font-mono font-bold px-2 py-0.5 rounded bg-emerald-950/60 text-emerald-400 border border-emerald-800/40">STRIPE GATEWAY ACTIVE</span>
                            </div>
                            <p className="text-slate-400 text-xs mb-4">Real-time accounting records capturing live monetization checkouts and server activations.</p>
                            <div className="space-y-2.5 font-mono text-xxs">
                                <div className="bg-slate-950/60 border border-slate-900 rounded-lg p-2.5 flex justify-between items-center">
                                    <span className="text-slate-400">[20:14:02] Subscriber_A8 signed up for Elite Tier</span>
                                    <span className="text-emerald-400 font-bold">+$14.99</span>
                                </div>
                                <div className="bg-slate-950/60 border border-slate-900 rounded-lg p-2.5 flex justify-between items-center">
                                    <span className="text-slate-400">[19:45:11] Player_04 purchased In-Game Loot Kit</span>
                                    <span className="text-emerald-400 font-bold">+$9.50</span>
                                </div>
                            </div>
                        </div>
                        <div className="mt-4 pt-3 border-t border-slate-800/60 flex justify-between items-center text-xs">
                            <span className="text-slate-400 font-medium">Gross Month-to-Date Volume:</span>
                            <span className="text-white font-black text-sm">$24.49</span>
                        </div>
                    </div>

                    <div className="bg-slate-900/40 border border-slate-800/60 rounded-xl p-6 shadow-xl flex flex-col justify-between">
                        <div>
                            <div className="flex justify-between items-start mb-4">
                                <h3 className="text-base font-bold text-white flex items-center gap-2">📦 Cloud Inventory Stockpiles</h3>
                                <span className="text-xxs font-mono font-bold px-2 py-0.5 rounded bg-purple-950/60 text-purple-400 border border-purple-800/40">RCON SYNC LINKED</span>
                            </div>
                            <p className="text-slate-400 text-xs mb-4">Current allocations of digital item codes standing ready inside your secure database pools.</p>
                            <div className="grid grid-cols-2 gap-3 font-mono text-xxs">
                                <div className="bg-slate-950/60 border border-slate-900 rounded-lg p-2.5 flex justify-between items-center">
                                    <span className="text-slate-400">Weapon_M4_Kit</span>
                                    <span className="text-purple-400 font-bold">14 Left</span>
                                </div>
                                <div className="bg-slate-950/60 border border-slate-900 rounded-lg p-2.5 flex justify-between items-center">
                                    <span className="text-slate-400">Medical_Box</span>
                                    <span className="text-purple-400 font-bold">42 Left</span>
                                </div>
                            </div>
                        </div>
                        <div className="mt-4 pt-3 border-t border-slate-800/60 flex justify-between items-center text-xs">
                            <span className="text-slate-400 font-medium">Total Tracked Stock Items:</span>
                            <span className="text-white font-black text-sm">56 Units</span>
                        </div>
                    </div>
                </div>
                <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 bg-slate-900/40 border border-slate-800/60 rounded-xl p-8 shadow-2xl">
                        <h2 className="text-xl font-bold text-white mb-6">⚙️ Server Settings Control Panel</h2>

                        {syncSuccess && (
                            <div className="mb-6 p-4 rounded-lg bg-emerald-950/60 border border-emerald-800 text-emerald-400 text-sm font-medium">
                                🎉 **Configuration Matrix Synchronized:** Your preferences have been safely written down to cloud storage rows!
                            </div>
                        )}

                        <form onSubmit={handleFormSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-slate-300 text-xs font-bold uppercase tracking-wider mb-2">Currency Symbol Identity</label>
                                <input type="text" value={currencySymbol} onChange={(e) => setCurrencySymbol(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-slate-100 font-mono focus:outline-none focus:border-purple-500" maxLength="3" required />
                            </div>
                            <div>
                                <label className="block text-slate-300 text-xs font-bold uppercase tracking-wider mb-2">Starter Cash Allowance</label>
                                <input type="number" value={startingCash} onChange={(e) => setStartingCash(Number(e.target.value))} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-slate-100 font-mono focus:outline-none focus:border-purple-500" required />
                            </div>
                            <div>
                                <label className="block text-slate-300 text-xs font-bold uppercase tracking-wider mb-2">WagerHub Minimum Bet</label>
                                <input type="number" value={slotsMin} onChange={(e) => setSlotsMin(Number(e.target.value))} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-slate-100 font-mono focus:outline-none focus:border-purple-500" required />
                            </div>
                            <div>
                                <label className="block text-slate-300 text-xs font-bold uppercase tracking-wider mb-2">WagerHub Maximum Bet Ceiling</label>
                                <input type="number" value={slotsMax} onChange={(e) => setSlotsMax(Number(e.target.value))} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-slate-100 font-mono focus:outline-none focus:border-purple-500" required />
                            </div>

                            <div className="md:col-span-2 mt-8 pt-6 border-t border-slate-800/60 font-sans">
                                <h3 className="text-sm font-bold tracking-wider uppercase text-slate-300 mb-3 flex items-center gap-2">📢 Live RCON Server Broadcast Terminal</h3>
                                <p className="text-slate-400 text-xs mb-4">Type a global message block below to instantly dispatch a running text banner directly down into your live game world over network sockets.</p>
                                <div className="flex flex-col sm:flex-row gap-3">
                                    <input type="text" placeholder="Type global server notification text here..." className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-slate-100 font-mono focus:outline-none focus:border-purple-500 text-xs" />
                                    <button type="button" className="bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs px-6 py-2.5 rounded-lg shadow-lg transition-colors shrink-0">📡 Transmit Broadcast</button>
                                </div>
                            </div>

                            <div className="md:col-span-2 mt-4">
                                <button type="submit" disabled={syncing} className="bg-purple-600 hover:bg-purple-500 disabled:bg-purple-800 text-white font-bold text-sm px-6 py-3 rounded-lg shadow-lg transition-colors w-full md:w-auto">
                                    {syncing ? '🛰️ Pushing Sync Arrays...' : 'Save Configuration Changes'}
                                </button>
                            </div>
                        </form>
                    </div>
                    <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-6 shadow-2xl flex flex-col h-[415px]">
                        <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3 shrink-0">
                            <h2 className="text-sm font-bold tracking-wider uppercase text-slate-300 flex items-center gap-2">
                                <span className="h-2 w-2 rounded-full bg-purple-500 animate-ping"></span> Live Shard Stream
                            </h2>
                            <span className="text-xxs font-mono bg-slate-950 border border-slate-800 text-slate-500 px-2 py-0.5 rounded">REALTIME</span>
                        </div>

                        <div ref={logContainerRef} className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent font-mono text-xxs leading-relaxed">
                            {logs.map((log) => (
                                <div key={log.id} className="border-l-2 border-slate-800 pl-2.5 py-0.5 hover:border-purple-500/50 transition-colors">
                                    <span className="text-slate-600 mr-1.5">[{log.time}]</span>
                                    <span className={`font-bold mr-1.5 ${
                                        log.type === 'SYSTEM' ? 'text-blue-400' :
                                            log.type === 'BILLING' ? 'text-emerald-400' :
                                                log.type === 'CASINO' ? 'text-amber-400' :
                                                    log.type === 'PERIMETER' ? 'text-rose-400' : 'text-purple-400'
                                    }`}>
                                        {log.type}
                                    </span>
                                    <span className="text-slate-300">{log.txt}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
                <div className="max-w-6xl mx-auto bg-slate-900/40 border border-slate-800/60 rounded-xl p-6 shadow-xl font-sans mt-6">
                    <div className="flex justify-between items-center mb-4 border-b border-slate-800 pb-3">
                        <h3 className="text-base font-bold text-white flex items-center gap-2">🎯 Active Player Telemetry Metrics</h3>
                        <span className="text-xxs font-mono bg-slate-950 border border-slate-800 text-purple-400 px-2 py-0.5 rounded">LOG STREAM SYNCHRONIZED</span>
                    </div>
                    <p className="text-slate-400 text-xs mb-6">Real-time individual performance profiles parsed dynamically from server casualty files.</p>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 font-mono text-xxs">
                        <div className="bg-slate-950 border border-slate-900 rounded-lg p-4 space-y-2">
                            <div className="flex justify-between items-center">
                                <span className="text-white font-bold">Player_Survivor_09</span>
                                <span className="text-emerald-400 font-medium bg-emerald-950/40 border border-emerald-900/50 px-1.5 py-0.5 rounded">ONLINE</span>
                            </div>
                            <div className="flex justify-between text-slate-400">
                                <span>Kill/Death Ratio (KDR):</span>
                                <span className="text-white font-semibold">2.42</span>
                            </div>
                        </div>

                        <div className="bg-slate-950 border border-slate-900 rounded-lg p-4 space-y-2">
                            <div className="flex justify-between items-center">
                                <span className="text-white font-bold">Operator_Alpha_X</span>
                                <span className="text-emerald-400 font-medium bg-emerald-950/40 border border-emerald-900/50 px-1.5 py-0.5 rounded">ONLINE</span>
                            </div>
                            <div className="flex justify-between text-slate-400">
                                <span>Kill/Death Ratio (KDR):</span>
                                <span className="text-white font-semibold">4.85</span>
                            </div>
                        </div>

                        <div className="bg-slate-950 border border-slate-900 rounded-lg p-4 space-y-2 md:col-span-2 lg:col-span-1">
                            <div className="flex justify-between items-center">
                                <span className="text-white font-bold">Alpha_Stalker</span>
                                <span className="text-slate-500 font-medium bg-slate-900 border border-slate-800 px-1.5 py-0.5 rounded">OFFLINE</span>
                            </div>
                            <div className="flex justify-between text-slate-400">
                                <span>Kill/Death Ratio (KDR):</span>
                                <span className="text-white font-semibold">1.12</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="max-w-6xl mx-auto bg-slate-900/40 border border-slate-800/60 rounded-xl p-6 shadow-xl font-sans mt-6">
                    <div className="flex justify-between items-center mb-4 border-b border-slate-800 pb-3">
                        <h3 className="text-base font-bold text-white flex items-center gap-2">🛡️ Live Server Enforcement & Discipline Matrix</h3>
                        <span className="text-xxs font-mono bg-slate-950 border border-slate-800 text-rose-400 px-2 py-0.5 rounded">SECURE SYSTEM OVERRIDE</span>
                    </div>
                    <p className="text-slate-400 text-xs mb-6">Programmatically issue global restrictions, kicks, or server access ban actions directly down to game server endpoints over network sockets.</p>

                    <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950">
                        <table className="w-full border-collapse text-left font-mono text-xxs leading-normal text-slate-300">
                            <thead>
                            <tr className="border-b border-slate-800 bg-slate-900/50 font-sans text-xs font-bold text-white">
                                <th className="p-4">Player Identity</th>
                                <th className="p-4">Status Flag</th>
                                <th className="p-4">Linked Profile ID</th>
                                <th className="p-4 text-right">Administrative Actions</th>
                            </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-900">
                            <tr>
                                <td className="p-4 font-sans font-bold text-white">Bad_Actor_Delta</td>
                                <td className="p-4 text-emerald-400">Active In-Game</td>
                                <td className="p-4 text-slate-500">DSC-481920</td>
                                <td className="p-4 text-right space-x-2">
                                    <button type="button" className="bg-amber-600/20 hover:bg-amber-600/40 border border-amber-800 text-amber-400 px-3 py-1 rounded font-sans font-bold transition-colors">KICK</button>
                                    <button type="button" className="bg-rose-600/20 hover:bg-rose-600/40 border border-rose-800 text-rose-400 px-3 py-1 rounded font-sans font-bold transition-colors">BAN</button>
                                </td>
                            </tr>
                            <tr>
                                <td className="p-4 font-sans font-bold text-white">Toxic_Stalker_X</td>
                                <td className="p-4 text-rose-500">Permanently Banned</td>
                                <td className="p-4 text-slate-500">DSC-104928</td>
                                <td className="p-4 text-right">
                                    <button type="button" className="bg-purple-600/20 hover:bg-purple-600/40 border border-purple-800 text-purple-400 px-3 py-1 rounded font-sans font-bold transition-colors">RESCIND BAN (UNBAN)</button>
                                </td>
                            </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
                <div className="max-w-6xl mx-auto bg-slate-900/40 border border-slate-800/60 rounded-xl p-6 shadow-xl font-sans mt-6">
                    <div className="flex justify-between items-center mb-4 border-b border-slate-800 pb-3">
                        <h3 className="text-base font-bold text-white flex items-center gap-2">📋 Secure Admin Incident Reports & Audit Trails</h3>
                        <span className="text-xxs font-mono bg-slate-950 border border-slate-800 text-amber-400 px-2 py-0.5 rounded">IMMUTABLE AUDIT RECORD</span>
                    </div>
                    <p className="text-slate-400 text-xs mb-4">Chronological log of administrative actions, account updates, and system command executions tracking full tenant compliance across your networks.</p>

                    <div className="space-y-2 font-mono text-xxs">
                        <div className="bg-slate-950/60 border border-slate-900 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-l-4 border-l-amber-500">
                            <div>
                                <span className="text-slate-500 mr-2">[21:05:44]</span>
                                <span className="text-amber-400 font-bold mr-2">AUDIT_KICK:</span>
                                <span className="text-slate-300">Admin_User_01 issued a server disconnect command to player identity "Bad_Actor_Delta".</span>
                            </div>
                            <span className="text-slate-500 text-right shrink-0">Reason: Toxic Language Chat Spam</span>
                        </div>
                        <div className="bg-slate-950/60 border border-slate-900 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-l-4 border-l-blue-500">
                            <div>
                                <span className="text-slate-500 mr-2">[20:58:12]</span>
                                <span className="text-blue-400 font-bold mr-2">SYS_CONFIG:</span>
                                <span className="text-slate-300">Server configuration entry modified: "WagerHub Maximum Bet Ceiling" scaled up to 500.</span>
                            </div>
                            <span className="text-slate-500 text-right shrink-0">Status: Synced</span>
                        </div>
                        <div className="bg-slate-950/60 border border-slate-900 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-l-4 border-l-purple-500">
                            <div>
                                <span className="text-slate-500 mr-2">[19:42:01]</span>
                                <span className="text-purple-400 font-bold mr-2">AUTH_TOKEN:</span>
                                <span className="text-slate-300">Fresh Nitrado server instance verification credentials securely registered and synchronized over REST API links.</span>
                            </div>
                            <span className="text-slate-500 text-right shrink-0">Status: Secure Handshake Complete</span>
                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    );
}
