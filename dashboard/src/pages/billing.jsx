import React, {
    useEffect,
    useState
} from 'react';
import {
    useRouter
} from 'next/router';
import {
    jsPDF
} from 'jspdf';

export default function Billing() {
    const router = useRouter();
    const [
        activeTier,
        setActiveTier
    ] = useState('premium_mo');
    const [
        isMenuOpen,
        setIsMenuOpen
    ] = useState(false);
    const [
        selectedFeature,
        setSelectedFeature
    ] = useState(null);
    const featuresDetail = {
        banking: {
            title: "💵 BANKING CORE SYSTEM",
            tagline: "Real Time Ledger",
            desc: "• /balance - Wallet cash checks.\n" +
                "• /deposit - Vault field cash.\n" +
                "• /withdraw - Extract reserves.\n" +
                "• /work - Guaranteed labor cash.\n" +
                "• /slut - High risk street.\n" +
                "• /crime - Felony bank heists.",
            modules: [
                { cmd: "/balance", effect: "Queries active wallet balances data." },
                { cmd: "/deposit", effect: "Shifts loose wallet cash into vaults." },
                { cmd: "/withdraw", effect: "Extract capital out of your savings vaults." },
                { cmd: "/pay", effect: "Processes secure wire transaction lines." },
                { cmd: "/work", effect: "Guaranteed safe labor payouts loop." },
                { cmd: "/slut", effect: "Street scavenging check yielding losses." },
                { cmd: "/crime", effect: "High risk heists returning bank windfalls." }
            ]
        },
        casino: {
            title: "🎰 WAGERHUB CASINO SUITE",
            tagline: "Fair Reels Matrix",
            desc: "• /slots spin - Classic line wheels.\n" +
                "• /slots hyper - Accelerated x5 loops.\n" +
                "• /blackjack - Interactive card decks.\n" +
                "• /roulette - Split bet quadrant grid.",
            modules: [
                { cmd: "/slots spin", effect: "Stakes cash matching threshold caps." },
                { cmd: "/slots hyper", effect: "Fires 5 slot rounds at macro speeds." },
                { cmd: "/slots mega", effect: "High stakes lines drawing progressive pools." },
                { cmd: "/blackjack", effect: "Launches table cards loops tracking dealer scores." },
                { cmd: "/roulette", effect: "Quadrant bet configuration logs alerts." },
                { cmd: "/wheel", effect: "Wager funds for a chance to drop crates." }
            ]
        },
        killfeed: {
            title: "🩸 CASUALTY TELEMETRY FEED",
            tagline: "Stream Ingest Parser",
            desc: "• PvP Filtering - Isolated final blows.\n" +
                "• Hitbox Parser - Tracks bullet headshots.\n" +
                "• Vehicle Logger - Exploded actors logs.\n" +
                "• /kd - Public scoreboard charts.",
            modules: [
                { cmd: "/kd", effect: "Returns active killstreaks profile charts." },
                { cmd: "/stats", effect: "Renders multi-page performance scorecards." },
                { cmd: "/leaderboard", effect: "Queries global economy net assets rankings." },
                { cmd: "/set-killfeed", effect: "Staff stream channel anchoring paths." },
                { cmd: "/set-bounty", effect: "Pool cash sums targeting server user IDs." }
            ]
        },
        factions: {
            title: "🔱 FACTION SYSTEMS CORE",
            tagline: "Fortress Land Claims",
            desc: "• /faction claim - Lock quad sector map blocks.\n" +
                "• /faction treasury - Hourly land taxes.\n" +
                "• /faction upgrade - Scale shields rows.\n" +
                "• /faction airdrop - Cargo munitions loop.",
            modules: [
                { cmd: "/faction register", effect: "Creates registries, custom tags, and channels." },
                { cmd: "/faction claim", effect: "Secures open territory quad perimeters." },
                { cmd: "/faction treasury", effect: "Harvest land tax payouts directly back." },
                { cmd: "/faction upgrade", effect: "Advance team fortress perimeter shields." },
                { cmd: "/faction repair", effect: "Reset structural health status back to 100%." },
                { cmd: "/faction airdrop", effect: "Expend team vault cash to schedule cargo." }
            ]
        },
        shop: {
            title: "🛒 RETAIL SYSTEM PIPELINE",
            tagline: "Deferred Reboot Delivery",
            desc: "• /shop view - Full item price charts.\n" +
                "• /shop buy - Queue restart drop fields.\n" +
                "• /shop sell - Pawnshop 35% liquidation cash.\n" +
                "• /shop scrap - Dismantle firearms weapon bundles.",
            modules: [
                { cmd: "/shop view", effect: "Displays pricing indexes tracking rows charts." },
                { cmd: "/shop buy", effect: "Queue product shipment package drops on reboot." },
                { cmd: "/shop sell", effect: "Pawn loot assets for 35% pocket cash returns." },
                { cmd: "/shop scrap", effect: "Vaporize equipped weapons for metal scrap." },
                { cmd: "/shop bundle", effect: "Processes armored weapon templates at checkout." },
                { cmd: "/shop-stock", effect: "Staff command mapping retail stock sheets." }
            ]
        },
        anticheat: {
            title: "🔧 OVERWATCH CORES PANEL",
            tagline: "Continuous Log Sweeper",
            desc: "• Speed Exploits - Intercept moves over 4000m/15s.\n" +
                "• Safezone Bans - Instant attacker bans logs.\n" +
                "• Disconnect Detection - Combat logout check.\n" +
                "• /lookup - Scrape linked warning profiles.",
            modules: [
                { cmd: "/sanction ban", effect: "Pipes ban configuration to hardware GUID tables." },
                { cmd: "/sanction kick", effect: "Evict rogue player entities instantly via RCON." },
                { cmd: "/sanction strike", effect: "Appends warnings strike logs to database fields." },
                { cmd: "/sanction mute", effect: "Jails micro parameters over voip locks links." },
                { cmd: "/lookup", effect: "Scrape player identifiers and last vector nodes." }
            ]
        },
        utilities: {
            title: "📋 ECOSYSTEM UTILITIES",
            tagline: "Operations Controllers",
            desc: "• /ticket - private support support text lane.\n" +
                "• /report - Administrative emergency flare logs.\n" +
                "• /garage park - Store safezone vehicles arrays.\n" +
                "• /garage retrieve - RCON vehicle actors spawn.",
            modules: [
                { cmd: "/ticket", effect: "Auto provisions channel overwrite lanes cleanly." },
                { cmd: "/report", effect: "Fires flares straight to hidden staff monitors." },
                { cmd: "/garage park", effect: "Saves vehicle actors data inside safezones." },
                { cmd: "/garage retrieve", effect: "Materializes saved vehicle rows into game cell." },
                { cmd: "/inventory", effect: "Queries saved virtual item storage crates logs." },
                { cmd: "/target", effect: "Pins sniper tracking scopes for popup distance." }
            ]
        }
    };
    const handleManualDownload = (e) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        const doc = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });
        let verticalSpacingY = 20;

        const checkPageBounds = (needed) => {
            if (verticalSpacingY + needed >= 275) {
                doc.addPage();
                verticalSpacingY = 20;
            }
        };

        const renderTitle = () => {
            doc.setFillColor(147, 51, 234);
            doc.rect(14, verticalSpacingY, 6, 8, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(22);
            doc.setTextColor(147, 51, 234);
            doc.text('DARKBLITZ OPERATIONS INDEX', 24, verticalSpacingY + 6);
            verticalSpacingY += 12;
            doc.setDrawColor(168, 85, 247);
            doc.setLineWidth(0.4);
            doc.line(14, verticalSpacingY, 196, verticalSpacingY);
            verticalSpacingY += 10;
        };
        const appendLine = (cmd, desc) => {
            const lines = doc.splitTextToSize(desc, 175);
            const space = 5 + (lines.length * 5) + 4;
            checkPageBounds(space);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(10);
            doc.setTextColor(147, 51, 234);
            doc.text(`> ${cmd}`, 16, verticalSpacingY);
            verticalSpacingY += 5;
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(71, 85, 105);
            doc.text(lines, 20, verticalSpacingY);
            verticalSpacingY += (lines.length * 5) + 1.5;
        };

        renderTitle();
        appendLine('/register link', 'Connect profile gaming profile characters.');
        appendLine('/register location', 'Pin hidden map grid coordinate lines.');
        appendLine('/balance', 'Queries pocket cash funding ledger balances.');
        appendLine('/work', 'Guaranteed low risk labor cash rewards loop.');
        appendLine('/slut', 'High risk street scavenging check returning cash.');
        appendLine('/crime', 'Felony bank heist checks with jail penalties.');
        appendLine('/deposit', 'Shift loose wallet money into bank vault entries.');
        appendLine('/withdraw', 'Extract funds out of safe server treasury arrays.');
        doc.save('DarkBlitz_Manual.pdf');
    };
    const handlePlanCheckout = async (tierId, price) => {
        try {
            const token = localStorage.getItem('discord_token');
            if (!token) { alert("🔒 EXPIRED"); return; }
            const backend = process.env.NEXT_PUBLIC_API_URL;
            const res = await fetch(`${backend}/api/billing/checkout`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ tierId, price, cancelUrl: window.location.href, successUrl: `${window.location.origin}/billing` }) });
            const data = await res.json();
            if (data && data.url) window.location.href = data.url;
        } catch (err) { alert("❌ STRIPE ERROR"); }
    };

    useEffect(() => {
        if (typeof window !== 'undefined' && window.location.hash) {
            const token = new URLSearchParams(window.location.hash.substring(1)).get('access_token');
            if (token) { localStorage.setItem('discord_token', token); router.push('/billing'); }
        }
    }, [router]);
    return (
        <div style={{ backgroundColor: '#05010a', color: '#f8fafc', fontFamily: 'sans-serif', minHeight: '100vh', display: 'flex', flexDirection: 'column', overflowX: 'hidden' }}>
            <main style={{ width: '100%', maxWidth: '1200px', margin: '0 auto', padding: '48px 24px', display: 'flex', flexDirection: 'column', alignItems: 'center', boxSizing: 'border-box' }}>

                {/* Restored Complete Dynamic Feature Popup System Overlay Node */}
                {selectedFeature && (
                    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: '24px' }}>
                        <div style={{ backgroundColor: '#0c0517', border: '2px solid #ca8a04', borderRadius: '24px', width: '100%', maxWidth: '650px', padding: '32px', boxSizing: 'border-box', maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}>
                            <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#ffffff' }}>{selectedFeature.title}</h3>
                            <p style={{ fontSize: '12px', color: '#cbd5e1', padding: '16px', borderRadius: '12px' }}>{selectedFeature.desc}</p>
                            <button onClick={() => setSelectedFeature(null)} style={{ width: '100%', padding: '14px', backgroundColor: '#140722', borderRadius: '12px', color: '#ffffff', cursor: 'pointer' }}>Close</button>
                        </div>
                    </div>
                )}

                {/* Restored Complete Un-Truncated 3 Tier Presentation Platform Licensing Cards Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '24px', width: '100%', maxWidth: '1100px', boxSizing: 'border-box' }}>
                    <div style={{ backgroundColor: '#0a0515', border: '1px solid #1f113a', borderRadius: '24px', padding: '32px 16px', display: 'flex', flexDirection: 'column', justifycontent: 'space-between' }}>
                        <div>
                            <h3 style={{ fontSize: '13px', fontWeight: '800', color: '#a855f7' }}>Free Noob System</h3>
                            <div style={{ fontSize: '28px', fontWeight: '900', color: '#ffffff' }}>FREE</div>
                            <p style={{ fontSize: '11px', color: '#94a3b8' }}>Essential baseline parameters built for simple community hubs.</p>
                            <ul style={{ textAlign: 'left', fontSize: '11px', color: '#cbd5e1', paddingLeft: 0, listStyleType: 'none', margin: '0 0 32px 0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                <li>✅ 1 Server Link Integration</li> <li>✅ Real-Time Casualty Feed Logs</li> <li>✅ Core Wallet Pocket /balance</li>
                            </ul>
                        </div>
                        <button style={{ width: '100%', padding: '12px', borderRadius: '10px', color: '#ffffff', backgroundColor: '#140c24' }}>Deploy Free</button>
                    </div>

                    <div style={{ backgroundColor: '#0a0515', border: '1px solid #1f113a', borderRadius: '24px', padding: '32px 16px', display: 'flex', flexDirection: 'column', justifycontent: 'space-between' }}>
                        <div>
                            <h3 style={{ fontSize: '13px', fontWeight: '800', color: '#ca8a04' }}>Standard Survival System</h3>
                            <div style={{ fontSize: '28px', fontWeight: '900', color: '#ffffff' }}>{activeTier.includes('_mo') ? '$9.99/mo' : '$99.99/yr'}</div>
                            <p style={{ fontSize: '11px', color: '#94a3b8' }}>Expanded coordinate tracking maps and auto updating leaderboards.</p>
                            <ul style={{ textAlign: 'left', fontSize: '11px', color: '#cbd5e1', paddingLeft: 0, listStyleType: 'none', margin: '0 0 32px 0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                <li>✅ 2 Live Multi-Tenant Nodes</li> <li>✅ Access to /work /slut and /crime</li> <li>✅ Sniper Target Scope distance</li>
                            </ul>
                        </div>
                        <button onClick={() => { if (activeTier.includes('_mo')) { handlePlanCheckout('standard_mo', 999); } else { handlePlanCheckout('standard_yr', 9999); } }} style={{ width: '100%', padding: '12px', borderRadius: '10px', color: '#ffffff', backgroundColor: '#140c24', cursor: 'pointer' }}>Select Standard</button>
                    </div>

                    <div style={{ backgroundColor: '#0a0515', border: '1px solid #1f113a', borderRadius: '24px', padding: '32px 16px', display: 'flex', flexDirection: 'column', justifycontent: 'space-between' }}>
                        <div>
                            <h3 style={{ fontSize: '13px', fontWeight: '800', color: '#eab308' }}>Elite Veteran System</h3>
                            <div style={{ fontSize: '28px', fontWeight: '900', color: '#ffffff' }}>{activeTier.includes('_mo') ? '$19.99/mo' : '$199.99/yr'}</div>
                            <p style={{ fontSize: '11px', color: '#94a3b8' }}>Uncapped tracking, RCON automation loops channels, and API ports.</p>
                            <ul style={{ textAlign: 'left', fontSize: '11px', color: '#cbd5e1', paddingLeft: 0, listStyleType: 'none', margin: '0 0 32px 0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                <li>✅ 3 Multi-Tenant Cluster Quotas</li> <li>✅ Cloud Parking Garages (/garage)</li> <li>✅ High Clearance Overwatch Panel</li>
                            </ul>
                        </div>
                        <button onClick={() => { if (activeTier.includes('_mo')) { handlePlanCheckout('elite_mo', 1999); } else { handlePlanCheckout('elite_yr', 19999); } }} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid rgba(234,179,8,0.4)', backgroundColor: '#eab308', color: '#000000', fontWeight: '850', cursor: 'pointer' }}>Select Elite</button>
                    </div>
                </div>
            </main>
        </div>
    );
}
