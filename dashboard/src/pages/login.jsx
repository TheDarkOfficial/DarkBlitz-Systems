import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { jsPDF } from 'jspdf';

export default function Login() {
    const router = useRouter();
    const [emailInput, setEmailInput] = useState('');
    const [activeTier, setActiveTier] = useState('premium_mo');
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [selectedFeature, setSelectedFeature] = useState(null);

    const featuresDetail = {
        banking: {
            title: "💵 SERVER BANKING & ECONOMY SYSTEM",
            tagline: "Centralized Multi-Tenant Ledger Sync",
            desc: "A fully automated multi-tenant banking network driving financial activity across server nodes natively.",
            modules: [
                { cmd: "/balance", effect: "Queries active database tables to return pocket cash and vault savings." },
                { cmd: "/deposit [amount | all]", effect: "Atomic ledger transfers shifting loose field cash to secure vaults." },
                { cmd: "/withdraw [amount | all]", effect: "Safely extracts saved vault capital assets back into wallet pockets." },
                { cmd: "/pay [user] [amount]", effect: "Processes secure peer-to-peer bank cash wires transfer natively." },
                { cmd: "/work", effect: "Guaranteed low-risk labor shift loop issuing safe pocket asset payouts." },
                { cmd: "/slut", effect: "High-risk street scavenging check yielding rewards or cash loss." },
                { cmd: "/crime", effect: "Maximum-risk felony raid check returning treasury windfalls or local jail bans." },
                { cmd: "/bank [info]", effect: "Displays detailed global server treasury indexes and macro parameters." },
                { cmd: "/steal [user]", effect: "High-risk tactical command path attempting to pickpocket pocket funds." }
            ]
        },
        casino: {
            title: "🎰 WAGERHUB CYBER-CASINO ENGINE",
            tagline: "High-Engagement Provably-Fair Gaming Suite",
            desc: "Boost community interaction intervals natively within text channels with slots, blackjack, and roulette pools.",
            modules: [
                { cmd: "/slots spin [bet]", effect: "Wagers individual line currency matching global table caps." },
                { cmd: "/slots hyper-spin [bet]", effect: "Premium macro loop running 5 consecutive spin rounds at high speed." },
                { cmd: "/slots mega-jackpot [bet]", effect: "High-stakes variant connected directly to progressive pool matrices." },
                { cmd: "/blackjack play [wager]", effect: "Launches an interactive card match tracking hits and stands." },
                { cmd: "/blackjack double-down", effect: "Doubles active table stakes mid-deal for accelerated 2.5x returns." },
                { cmd: "/blackjack insurance", effect: "Side protection bet shielding assets if a dealer splits cards on an Ace." },
                { cmd: "/blackjack high-table", effect: "VIP high-roller deck rooms ($2,500 minimum stake) with 3x multipliers." },
                { cmd: "/roulette [bet]", effect: "Complete split bet quadrant roulette wagering board tracking layout paths." },
                { cmd: "/wheel [stake]", effect: "Wagers cash capital for a 35% probability chance to spawn weapon bundles." }
            ]
        },
        killfeed: {
            title: "🩸 TELEMETRY TRACKING & CASUALTY FEED",
            tagline: "Asynchronous Log Stream Event Parser",
            desc: "An advanced, asynchronous event parser reading platform logs over-the-air to extract final blows and stat leaderboards.",
            modules: [
                { cmd: "/kd", effect: "Public utility displaying current killstreaks, deaths, and peak historical records." },
                { cmd: "/stats", effect: "Renders complete scorecard tracking PvP kills, headshot percentages, and lifetimes." },
                { cmd: "/leaderboard [metric]", effect: "Queries data rows to print global economy, K/D, or activity ladders." },
                { cmd: "/set-killfeed [channel]", effect: "Staff command anchoring real-time combat cross-match log event streams." },
                { cmd: "/set-bounty [user] [pool]", effect: "Pools public cash assets to place open contract bounties on server targets." }
            ]
        },
        factions: {
            title: "🔱 PREMIUM FACTION HQ SUBSYSTEMS",
            tagline: "Fortress Land Claims & Tactical Warfare perimeters",
            desc: "Empower groups with specialized alliance tools, territory claims, vault logs, and heavy air drops.",
            modules: [
                { cmd: "/faction register [tag] [name]", effect: "Creates a team registry, auto-allocating custom tagging and channels." },
                { cmd: "/faction claim [sector]", effect: "Secures open coordinate quadrant sector map block as team land." },
                { cmd: "/faction treasury", effect: "Harvests collected hourly land territory tax dividends back to vaults." },
                { cmd: "/faction upgrade", effect: "Expends vault cash capital to advance perimeter defense grid shielding tiers." },
                { cmd: "/faction repair", effect: "Pulls team capital to reset structural fortification shields back to 100%." },
                { cmd: "/faction vault-transfer", effect: "Executes direct bank-to-bank electronic wires between allied vaults." },
                { cmd: "/faction vault-log", effect: "Queries an immutable cloud log displaying the last 20 audit entries." },
                { cmd: "/faction bounty-hunt [tag]", effect: "Pools collective vault assets to place contract bounties on rival tags." },
                { cmd: "/faction strike-list", effect: "Indexes and displays a scannable manifest of all pending bounty contracts." },
                { cmd: "/faction intel", effect: "Triggers drone radar sweeps, returning active enemy perimeter counts." },
                { cmd: "/faction safelogout", effect: "Commands RCON to kick your operator entity and engage a logout shield." },
                { cmd: "/faction alliance [tag]", effect: "Registers formal coalitions to prevent friendly-fire tracking collisions." },
                { cmd: "/faction construct", effect: "Assembles tier-3 siege breach weapon packs directly on your player position." },
                { cmd: "/faction airdrop [coords]", effect: "Expends $45,000 vault funding to schedule cargo airdrops in conflict zones." }
            ]
        },
        shop: {
            title: "🛒 RETAIL OPERATIONS & LOGISTICS PIPELINE",
            tagline: "Deferred Server Reboot Delivery Matrix",
            desc: "Manage server storefront layouts cleanly. Connects checkout systems straight to user geolocations, shifting purchased item crates into restart delivery buffer queues.",
            modules: [
                { cmd: "/shop view", effect: "Displays full catalog item codes, description parameters, and costs." },
                { cmd: "/shop buy [code]", effect: "Purchases a product, buffering the delivery payload to deploy on next reboot." },
                { cmd: "/shop sell [item-id]", effect: "Pawnshop terminal yielding a flat 35% pocket cash payout return over RCON." },
                { cmd: "/shop scrap [firearm]", effect: "Vaporize equipped firearms, dropping raw metal scrap materials on site." },
                { cmd: "/shop trade-ins", effect: "Decommissions rolling vehicle actors from map cells in exchange for cargo crates." },
                { cmd: "/shop buy-back", effect: "Liquidates warehouse records back to dark market vendors for cash injections." },
                { cmd: "/shop bundle [tier]", effect: "Processes multi-item armor, ammo, and weapon checkout templates over RCON." },
                { cmd: "/shop supply-drop [coords]", effect: "Orders heavy logistics vehicle transports down onto precise map lines." },
                { cmd: "/shop sync-payment", effect: "Scans active Stripe billing records to safely recover dropped field caches." },
                { cmd: "/shop-stock [item] [qty]", effect: "Staff utility to adjust available retail inventories and pricing tables." }
            ]
        },
        anticheat: {
            title: "🔧 PREDICTIVE AUTOMATED ANTICHEAT ENGINE",
            tagline: "Continuous Algorithmic Log Sweeper Overwatch",
            desc: "Protect the server architecture hands-free. Runs multi-threaded logarithmic validation passes to intercept speed exploits, combat logs disconnect traps, and attacker safezone loops.",
            modules: [
                { cmd: "/sanction kick [user] [reason]", effect: "Commands RCON sockets to immediately evict a disruptive player entity." },
                { cmd: "/sanction ban [user] [reason]", effect: "Pipes a terminal ban configuration packet to permanent GUID hardware blacklists." },
                { cmd: "/sanction warning [user]", effect: "Logs strike counts to permanent data tables, auto-banning upon strike caps." },
                { cmd: "/sanction temporary-mute", effect: "Jails microphone parameters by injecting mutevoip strings over RCON." },
                { cmd: "/sanction force-purge [user]", effect: "Hard-deletes rogue character database rows and tracking vectors instantly." },
                { cmd: "/sanction parole-revocation", effect: "Revokes early release waivers, locking account slots under voip seals." },
                { cmd: "/sanction spawn-item [id]", effect: "Spawns material items directly onto coordinates via RCON loops." },
                { cmd: "/sanction seasonal-wipe", effect: "Archives seasonal stats to the Hall of Fame table and resets records down to zero." },
                { cmd: "/lookup [gamertag]", effect: "Scrapes link identifiers, last known map vectors, and warning strike profiles." }
            ]
        },
        utilities: {
            title: "📋 PLATFORM UTILITIES & SUPPORT SYSTEMS",
            tagline: "Ecosystem Operations Controllers",
            desc: "Core user utility commands assisting day-to-day player tasks, base radar monitoring loops, parking operations, help tickets fields, and privilege configurations.",
            modules: [
                { cmd: "/ticket [reason]", effect: "Auto-provisions private text channels overwriting permission keys between users and staff." },
                { cmd: "/report [dispute]", effect: "Emergency utility deploying real-time flare pings to private staff monitoring feeds." },
                { cmd: "/garage park", effect: "Stores occupied vehicles into cloud datasets securely inside safezone areas." },
                { cmd: "/garage retrieve [id]", effect: "Commands RCON sockets to materialize saved vehicle actors back into game cells." },
                { cmd: "/inventory", effect: "Queries character inventory configurations and saved virtual storage crates data." },
                { cmd: "/random-loadout", effect: "Generates custom random gear weapon templates for high-dopamine spawn lives." },
                { cmd: "/target [coords]", effect: "Pins sniper tracking scopes, calculating distance popups on your next kill confirm." },
                { cmd: "/add-target [coords]", effect: "Staff utility to register custom high-value combat prize package markers." },
                { cmd: "/add-zone [safe | radio]", effect: "Staff map tool defining safe perimeters or custom dynamic radioactive zone loops." },
                { cmd: "/set-casino [min | max]", effect: "Staff calibration pane modifying table limit constraints and progressive caps." },
                { cmd: "/set-privileges [user] [lvl]", effect: "Staff utility configuring authorization clearance nodes across variables data." },
                { cmd: "/bot-status", effect: "Queries memory arrays, API latencies, socket paths, and infrastructure status." }
            ]
        }
    };
    const handleManualDownload = (e) => {
        if (e) { e.preventDefault(); e.stopPropagation(); }
        const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        let verticalSpacingY = 20;

        const checkPageBounds = (neededSpacing) => {
            if (verticalSpacingY + neededSpacing >= 275) { doc.addPage(); verticalSpacingY = 20; }
        };

        const renderTitle = () => {
            doc.setFillColor(147, 51, 234); doc.rect(14, verticalSpacingY, 6, 8, 'F');
            doc.setFont('helvetica', 'bold'); doc.setFontSize(22); doc.setTextColor(147, 51, 234);
            doc.text('DARKBLITZ OPERATIONS CORE BINDER', 24, verticalSpacingY + 6); verticalSpacingY += 12;
            doc.setDrawColor(168, 85, 247); doc.setLineWidth(0.4); doc.line(14, verticalSpacingY, 196, verticalSpacingY); verticalSpacingY += 10;
        };

        const appendSectionHeaderNode = (title) => {
            checkPageBounds(16); doc.setFillColor(202, 138, 4); doc.rect(14, verticalSpacingY, 4, 5, 'F');
            doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(202, 138, 4);
            doc.text(title, 21, verticalSpacingY + 4); verticalSpacingY += 8;
        };

        const appendLine = (cmd, desc, result = '') => {
            const descLines = doc.splitTextToSize(desc, 175);
            const neededSpace = 5 + (descLines.length * 5) + (result ? 6 : 0) + 4;
            checkPageBounds(neededSpace);
            doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(147, 51, 234);
            doc.text(`> ${cmd}`, 16, verticalSpacingY); verticalSpacingY += 5;
            doc.setFont('helvetica', 'normal'); doc.setTextColor(71, 85, 105);
            doc.text(descLines, 20, verticalSpacingY); verticalSpacingY += (descLines.length * 5);
            if (result) { doc.setFont('helvetica', 'italic'); doc.setTextColor(16, 185, 129); doc.text(result, 20, verticalSpacingY); verticalSpacingY += 6; }
            verticalSpacingY += 1.5;
        };

        renderTitle();
        appendSectionHeaderNode('PHASE 1: ACCOUNT LINKING & GEOLOCATION PINS');
        appendLine('/register link [gamertag] [platform]', 'Maps active Discord profiles to live character tokens natively with 7-day age firewalls.', '>>> Identity profile tracking metrics resolved successfully.');
        appendLine('/register location [coords]', 'Pins hidden coordinates parameters rows ephemerally hidden away from enemy surveillance grids maps.');

        appendSectionHeaderNode('PHASE 2: INDIVIDUAL BANKING & ECONOMY FRAMEWORKS');
        appendLine('/balance', 'Queries liquid wallet pockets funding checks and vaults savings fund totals carried on your operator character.');
        appendLine('/deposit [amount | all]', 'Atomic ledger transfers moving loose field cash money straight into secured bank vault balance rows.');
        appendLine('/withdraw [amount | all]', 'Liquidates vaulted assets funding matrices back to active wallet cash pocket data frames.');
        appendLine('/pay [user] [amount]', 'Processes secure peer-to-peer wallet wire transactions backed with anti-exploit validation verification modules.');
        appendLine('/work', 'Safe freelance labor shifts loop issuing standard rank-scaled payroll cash rewards natively.');
        appendLine('/slut', 'High-risk street scavenging check yielding enhanced funds returns or instantaneous pocket capital extractions.');
        appendLine('/crime', 'Maximum-risk bank heists check simulation returning treasury windfalls or text jail bans penalties.');
        appendLine('/bank [info]', 'Displays detailed server net assets indices parameters data tracking variables.');
        appendLine('/steal [user]', 'Attempts to pickpocket pocket ledger rows from target users profiles with heavy fallback failure penalties.');

        doc.addPage(); verticalSpacingY = 20;
        appendSectionHeaderNode('PHASE 3: ADVANCED FACTION MANAGEMENT INFRASTRUCTURE');
        appendLine('/faction register [tag] [name]', 'Creates alliance registries, custom roles tagging tags, text categories, and hidden voice HQs.');
        appendLine('/faction claim [sector]', 'Secures open coordinate boundary sector quad map blocks as locked team lands perimeter.');
        appendLine('/faction treasury', 'Harvest land tax payouts dividends collected hourly directly back into the faction vault data columns.');
        appendLine('/faction upgrade', 'Expends vault capital funding lines to advance structural perimeter defense grid shields levels over RCON.');
        appendLine('/faction repair', 'Reset structural fortification shields and perimeters armor variables back to peak 100% profiles metrics.');
        appendLine('/faction vault-transfer [tag] [sum]', 'Executes direct bank-to-bank electronic wires to safely shift cash between allied clan vaults.');
        appendLine('/faction vault-log', 'Queries immutable cloud database sheets to return audited layout tables of last 20 transaction records entries.');
        appendLine('/faction bounty-hunt [tag] [pool]', 'Pools team funding to place a global contract bounty targeting rival tag prefixes over active game screens.');
        appendLine('/faction strike-list', 'Tracking manifest scannable array layout showing all unresolved active assassination contracts cross-server.');
        appendLine('/faction intel', 'Triggers radar drone checks sweeps near claims lines, returning footprints trace count vectors nearby.');
        appendLine('/faction safelogout', 'Commands RCON interfaces to kick entity profiles and engage logout shields armor protections over vectors.');
        appendLine('/faction alliance [tag]', 'Registers formal coalitions entries to completely prevent friendly fire tracking collision tracking paths.');
        appendLine('/faction construct', 'Assembles heavy tier-3 siege breakthrough base weapons pack caches directly on active position.');
        appendLine('/faction airdrop [coords]', 'Expend team vault capital funding to route heavy ammunition cargo package drops down onto conflict lines.');
        doc.addPage(); verticalSpacingY = 20;
        appendSectionHeaderNode('PHASE 4: RETAIL STOREFRONT & RESET DELIVERIES LOGISTICS');
        appendLine('/shop view', 'Displays pricing indexes tracking available catalog items description profiles data inventories.');
        appendLine('/shop buy [code]', 'Acquires shop assets, buffering payloads into deferred delivery queues dropping on 3-hour restart loops.');
        appendLine('/shop sell [item-id]', 'Pawnshop terminal interface returning a flat 35% pocket cash liquidation value return over RCON panels.');
        appendLine('/shop scrap [firearm]', 'Vaporizes equipped weapons assets for metal components crafting parts supplies directly on player locations.');
        appendLine('/shop trade-ins', 'Decommissions rolling vehicle actors from cells in exchange for base building component crates packages.');
        appendLine('/shop buy-back', 'Liquidates excess warehouse records back to dark market vendors for instantaneous wallet money injections.');
        appendLine('/shop bundle [tier]', 'Processes armored weapon templates checkout packages in single database checkout loops path maps.');
        appendLine('/shop supply-drop [coords]', 'Orders heavy logistics vehicle cargo drops transports down onto precise coordinate perimeters.');
        appendLine('/shop sync-payment', 'Scans active Stripe transaction logs to safely recover dropped field caches if an error occurs.');

        appendSectionHeaderNode('PHASE 5: WAGERHUB DIGITAL REELS CASINO SUITE MATRICES');
        appendLine('/slots spin [bet]', 'Wagers individual wallet cash matching global table threshold limits constraints configuration profiles.');
        appendLine('/slots hyper-spin [bet]', 'Premium macro loops processing 5 consecutive reel spins consecutively at high computational speeds.');
        appendLine('/slots mega-jackpot [bet]', 'High stakes slots drawing progression multipliers matching progressive treasury pools arrays lines.');
        appendLine('/blackjack play [wager]', 'Launches an interactive card match session tracking counts values pushes.');
        appendLine('/blackjack double-down', 'Doubles active table stakes mid-deal for accelerated 2.5x money multiplier payouts loops returns.');
        appendLine('/blackjack insurance', 'Side protection wager shielding pocket cash variables if the dealer splits cards on Ace overlays.');
        appendLine('/blackjack high-table', 'Exclusive VIP high-roller spaces ($2,500 minimum limits constraints) with 3x payout index scalers.');
        appendLine('/roulette [bet]', 'Enters quadrant splitting bets maps tracking indicators boards.');
        appendLine('/wheel [stake]', 'Spin cash vectors for a 35% probability chance to spawn military supply cargo caches drop boxes.');

        doc.addPage(); verticalSpacingY = 20;
        appendSectionHeaderNode('PHASE 6: PUBLIC COMMUNITY UTILITIES & GARAGE ARRAYS');
        appendLine('/ticket [reason]', 'Auto provisions private text channels overwrite lanes between operators and active help desks teams.');
        appendLine('/report [dispute]', 'Fires emergency flares notification indicators straight onto hidden admin channels dashboard feeds.');
        appendLine('/garage park', 'Stores occupied vehicle actors securely inside safety zone database tables.');
        appendLine('/garage retrieve [id]', 'Commands RCON sockets to materialize saved vehicle actor variables safely back inside safe perimeters.');
        appendLine('/inventory', 'Queries character inventories layout configurations and virtual storage items bins.');
        appendLine('/random-loadout', 'Generates customized random gear and survival challenges weapons setups templates.');
        appendLine('/target [coords]', 'Pins sniper tracking scopes, calculating distance calculations popup logs on combat kill confirms.');

        appendSectionHeaderNode('PHASE 7: HIGH-CLEARANCE ADMIN OVERWATCH MATRICES (STAFF OVERSIGHT ONLY)');
        appendLine('/sanction kick [user]', 'Commands RCON console interface links to immediately evict a disruptive account profile.');
        appendLine('/sanction ban [user]', 'Pipes terminal ban configurations packets into permanent data GUID hardware blacklists logs.');
        appendLine('/sanction warning [user]', 'Appends warnings strikes counters fields onto database logs, auto-banning on maximum cap metrics.');
        appendLine('/sanction temporary-mute', 'Jails mic parameters voice lines over RCON by writing mutevoip parameter overrides scripts.');
        appendLine('/sanction permit-temporary', 'Configures time-restricted server white-list clearance authorization nodes credentials for guest entities.');
        appendLine('/sanction force-purge [user]', 'Hard-deletes rogue user profiles database rows, tracking map nodes, and cache records traces instantly.');
        appendLine('/sanction parole-revocation', 'Revokes early release waivers files, locking account slots back under deep security voip restrictions seals.');
        appendLine('/sanction spawn-item [id]', 'Injects standalone resource item code assets straight onto target vectors via console loops paths.');
        appendLine('/sanction seasonal-wipe', 'Archives current records data to Hall of Fame table rows and resets active tracking ladders cleanly to zero.');
        appendLine('/lookup [gamertag]', 'Scrapes link identifiers numbers, strike records history profiles, last known grid coordinates maps, and bans vectors.');
        appendLine('/add-target [coords]', 'Administrative marker utility injecting high-value prize cache tracking boxes onto world nodes paths.');
        appendLine('/add-zone [safe | radio]', 'Staff coordinates configuration tool mapping safe perimeters or dynamic radioactive zone particle streams cycles.');
        appendLine('/set-casino [min | max]', 'Calibrates cyber-casino table limits, progressive progression caps indices, and progressive baseline scales.');
        appendLine('/set-privileges [user]', 'Oversight command tuning permission node credentials tiers configurations across multi-tenant database tables.');
        appendLine('/shop-stock [item] [qty]', 'Modifies available retail counts levels and price index rows settings across storefront files.');
        appendLine('/bot-status', 'Queries core computational memory allocations arrays, web API latencies, socket paths, and cron daemons status profiles.');

        doc.save('DarkBlitz_Operations_Manual.pdf');
    };
    const handlePlanCheckout = async (planTierId, amountPrice) => {
        try {
            const storedToken = localStorage.getItem('discord_token');
            if (!storedToken) { alert("🔒 SESSION EXPIRED: Please authenticate account identity via the initialization button."); return; }
            const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
            const response = await fetch(`${backendUrl}/api/billing/checkout`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${storedToken}` }, body: JSON.stringify({ tierId: planTierId, price: amountPrice, cancelUrl: window.location.href, successUrl: `${window.location.origin}/billing?session=success` }) });
            const sessionData = await response.json();
            if (sessionData && sessionData.url) window.location.href = sessionData.url;
        } catch (error) { alert("❌ PAYMENT ERROR: Stripe endpoint layers unreachable."); }
    };

    const handleDiscordLogin = () => {
        const clientId = process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID;
        if (!clientId) {
            alert("⚠️ Missing NEXT_PUBLIC_DISCORD_CLIENT_ID in environment configuration.");
            return;
        }
        const redirectUri = typeof window !== 'undefined' ? `${window.location.origin}/login` : '';
        window.location.href = `https://discord.com{clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=token&scope=identify%20guilds`;
    };

    useEffect(() => {
        if (typeof window !== 'undefined' && window.location.hash) {
            const token = new URLSearchParams(window.location.hash.substring(1)).get('access_token');
            if (token) { localStorage.setItem('discord_token', token); router.push('/billing'); }
        }
    }, [router]);
    return (
        <div style={{ backgroundColor: '#05010a', color: '#f8fafc', fontFamily: 'sans-serif', minHeight: '100vh', display: 'flex', flexDirection: 'column', position: 'relative', overflowX: 'hidden', margin: 0, padding: 0 }}>

            <div style={{ position: 'fixed', top: 0, left: isMenuOpen ? 0 : '-340px', width: '340px', height: '100vh', backgroundColor: '#0a0414', borderRight: '2px solid #a855f7', boxShadow: '25px 0 50px #000', zIndex: 100, transition: 'all 0.3s ease', padding: '32px 24px', boxSizing: 'border-box', overflowY: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                    <span style={{ fontSize: '15px', fontWeight: '900', letterSpacing: '2px', color: '#a855f7' }}>SYSTEM FUNCTIONS</span>
                    <button onClick={() => setIsMenuOpen(false)} style={{ backgroundColor: 'transparent', border: 'none', color: '#ca8a04', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' }}>✕</button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {Object.keys(featuresDetail).map((key) => (
                        <button key={key} onClick={() => setSelectedFeature(featuresDetail[key])} style={{ width: '100%', textAlign: 'left', backgroundColor: '#120722', border: '1px solid rgba(168,85,247,0.2)', padding: '14px', borderRadius: '10px', color: '#ffffff', cursor: 'pointer', fontWeight: '700', fontSize: '12px' }}>{featuresDetail[key].title}</button>
                    ))}
                </div>
            </div>

            <div style={{ width: '100%', position: 'relative', zIndex: 10 }}>
                <div style={{ width: '100%', height: '145px', backgroundImage: 'url("/DarkBlitz Banner.jpg")', backgroundSize: '100% auto', backgroundPosition: 'center 38%', backgroundRepeat: 'no-repeat', borderBottom: '3px solid #a855f7', boxShadow: '0 10px 40px #000', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                    <button onClick={() => setIsMenuOpen(true)} style={{ position: 'absolute', top: '24px', left: '24px', backgroundColor: 'rgba(10,4,20,0.9)', border: '2px solid #a855f7', borderRadius: '12px', padding: '12px 20px', color: '#ffffff', fontWeight: '800', fontSize: '11px', cursor: 'pointer', boxShadow: '0 0 15px #a855f7' }}>☰ MENU</button>
                </div>
            </div>
            <main style={{ width: '100%', maxWidth: '1200px', margin: '0 auto', padding: '48px 24px', display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', zIndex: 10, boxSizing: 'border-box' }}>
                {selectedFeature && (
                    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: '24px' }}>
                        <div style={{ backgroundColor: '#0c0517', border: '2px solid #ca8a04', borderRadius: '24px', width: '100%', maxWidth: '650px', padding: '32px', boxSizing: 'border-box', boxShadow: '0 0 50px rgba(168,85,247,0.25)', maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}>
                            <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#ffffff', margin: '0 0 4px 0', letterSpacing: '-0.5px' }}>{selectedFeature.title}</h3>
                            <p style={{ fontSize: '10px', fontWeight: '800', color: '#ca8a04', textTransform: 'uppercase', margin: '0 0 16px 0', letterSpacing: '1px' }}>{selectedFeature.tagline}</p>

                            <div style={{ flex: 1, overflowY: 'auto', marginBottom: '24px', paddingRight: '8px' }}>
                                <p style={{ fontSize: '13px', color: '#cbd5e1', lineHeight: '1.6', margin: '0 0 20px 0', textAlign: 'left' }}>{selectedFeature.desc}</p>
                                <div style={{ borderTop: '1px solid rgba(168,85,247,0.15)', paddingTop: '16px' }}>
                                    <span style={{ fontSize: '11px', fontWeight: '800', color: '#a855f7', display: 'block', marginBottom: '12px', letterSpacing: '1.5px', textTransform: 'uppercase' }}>Available Discord Slash Commands</span>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                        {selectedFeature.modules.map((mod, i) => (
                                            <div key={i} style={{ backgroundColor: '#06010f', border: '1px solid rgba(168,85,247,0.1)', padding: '12px', borderRadius: '10px', display: 'flex', flexDirection: 'column', gap: '2px', textAlign: 'left' }}>
                                                <code style={{ fontSize: '12px', color: '#f43f5e', fontWeight: '800', fontFamily: 'monospace' }}>{mod.cmd}</code>
                                                <span style={{ fontSize: '11px', color: '#94a3b8', lineHeight: '1.4' }}>{mod.effect}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                            <button onClick={() => setSelectedFeature(null)} style={{ width: '100%', padding: '14px', backgroundColor: '#140722', border: '1px solid rgba(168,85,247,0.4)', borderRadius: '12px', color: '#ffffff', fontWeight: '700', cursor: 'pointer' }}>Close Specifications</button>
                        </div>
                    </div>
                )}
                <div style={{ position: 'relative', width: '400px', height: '400px', backgroundColor: '#0a0414', border: '3px solid rgba(168,85,247,0.5)', borderRadius: '32px', boxShadow: '0 0 70px rgba(168,85,247,0.25), inset 0 0 30px rgba(168,85,247,0.1)', marginBottom: '48px', boxSizing: 'border-box', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{ width: '100%', height: '100%', backgroundImage: 'url("/DarkBlitz Bot.jpg")', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat', position: 'relative', zIndex: '10' }} />
                </div>

                <h1 style={{ fontSize: '44px', fontWeight: '900', lineHeight: '1.1', color: '#ffffff', margin: '0 0 24px 0', maxWidth: '850px', letterSpacing: '-1.5px' }}>
                    The Ultimate <span style={{ background: 'linear-gradient(to right, #22d3ee, #c084fc, #f43f5e)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Administration Machine</span> for Discord Servers
                </h1>
                <p style={{ fontSize: '16px', color: '#94a3b8', lineHeight: '1.6', maxWidth: '750px', margin: '0 0 48px 0', letterSpacing: '0.4px' }}>
                    Automate complex multi-tenant server monitoring loops, route transactional game networks, manage secure storefront networks, and host localized casino layers natively driven within your community grids.
                </p>

                <div style={{ backgroundColor: 'rgba(14, 8, 28, 0.7)', border: '1px dashed rgba(168, 85, 247, 0.4)', borderRadius: '16px', padding: '16px 24px', width: '100%', maxWidth: '550px', marginBottom: '48px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxSizing: 'border-box', textAlign: 'left' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '42px', height: '42px', backgroundColor: '#e11d48', borderRadius: '10px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 15px rgba(225,29,72,0.4)', shrink: 0 }}>
                            <span style={{ fontSize: '10px', fontWeight: '900', color: '#ffffff', letterSpacing: '0.5px' }}>PDF</span>
                        </div>
                        <div>
                            <h4 style={{ margin: '0 0 4px 0', fontSize: '13px', fontWeight: '700', color: '#ffffff' }}>📄 Systems Operation Manual v2.0</h4>
                            <p style={{ margin: '0', fontSize: '11px', color: '#94a3b8' }}>Generate and download your high-precision step-by-step PDF onboarding blueprints.</p>
                        </div>
                    </div>
                    <button onClick={handleManualDownload} style={{ backgroundColor: '#1e1135', border: '1px solid rgba(168, 85, 247, 0.5)', borderRadius: '8px', padding: '10px 20px', color: '#d8b4fe', fontSize: '11px', fontWeight: '700', letterSpacing: '1px', textTransform: 'uppercase', whiteSpace: 'nowrap', boxShadow: '0 0 10px rgba(168, 85, 247, 0.2)', cursor: 'pointer' }}>Get PDF Manual</button>
                </div>

                <div style={{ width: '100%', maxWidth: '550px', backgroundColor: '#0b0517', border: '1px solid rgba(168, 85, 247, 0.3)', padding: '32px', borderRadius: '24px', boxShadow: '0 0 60px rgba(0,0,0,0.6)', display: 'flex', flexDirection: 'column', alignItems: 'center', boxSizing: 'border-box', marginBottom: '64px' }}>
                    <h2 style={{ fontSize: '14px', fontWeight: '800', letterSpacing: '2.5px', textTransform: 'uppercase', color: '#cbd5e1', margin: '0 0 8px 0' }}>Register Server For Staging Slots</h2>
                    <p style={{ fontSize: '11px', color: 'rgba(168, 85, 247, 0.7)', fontWeight: '600', margin: '0 0 24px 0' }}>Gain instant access to automated data trackers, virtual store databases, and live runtime slots.</p>
                    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <input type="email" value={emailInput} onChange={(e) => setEmailInput(e.target.value)} placeholder="Enter Administrator Email Address..." style={{ width: '100%', backgroundColor: '#120b22', border: '1px solid rgba(168, 85, 247, 0.3)', borderRadius: '12px', padding: '16px', fontSize: '13px', color: '#ffffff', fontFamily: 'monospace', boxSizing: 'border-box', outline: 'none' }} />
                        <button onClick={handleDiscordLogin} style={{ width: '100%', background: 'linear-gradient(to right, #9333ea, #ca8a04)', color: '#ffffff', fontWeight: '800', fontSize: '12px', letterSpacing: '2px', textTransform: 'uppercase', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer', boxShadow: '0 0 25px rgba(168,85,247,0.35)' }}>Initialize Network Connection</button>
                    </div>
                </div>
                <h2 style={{ fontSize: '18px', fontWeight: '800', letterSpacing: '4px', textTransform: 'uppercase', color: '#ffffff', marginBottom: '12px' }}>💎 PLATFORM LICENSING TIER MATRIX</h2>

                <div style={{ display: 'flex', gap: '12px', marginBottom: '32px', backgroundColor: '#0e061c', padding: '6px', borderRadius: '12px', border: '1px solid rgba(168,85,247,0.2)' }}>
                    <button onClick={() => setActiveTier('premium_mo')} style={{ padding: '8px 20px', borderRadius: '8px', border: 'none', fontSize: '11px', fontWeight: '800', letterSpacing: '1px', textTransform: 'uppercase', cursor: 'pointer', backgroundColor: activeTier.includes('_mo') ? '#a855f7' : 'transparent', color: '#ffffff', transition: 'all 0.2s' }}>Monthly Bill</button>
                    <button onClick={() => setActiveTier('premium_yr')} style={{ padding: '8px 20px', borderRadius: '8px', border: 'none', fontSize: '11px', fontWeight: '800', letterSpacing: '1px', textTransform: 'uppercase', cursor: 'pointer', backgroundColor: activeTier.includes('_yr') ? '#ca8a04' : 'transparent', color: '#ffffff', transition: 'all 0.2s' }}>Annual Pass (Save ~16%）</button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '24px', width: '100%', maxWidth: '1100px', textAlign: 'center', boxSizing: 'border-box', alignItems: 'stretch', marginBottom: '64px' }}>
                    <div style={{ backgroundColor: '#0a0515', border: activeTier.startsWith('free') ? '2px solid #a855f7' : '1px solid #1f113a', borderRadius: '24px', padding: '32px 16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', cursor: 'pointer' }} onClick={() => setActiveTier(activeTier.includes('_mo') ? 'free_mo' : 'free_yr')}>
                        <div>
                            <h3 style={{ fontSize: '13px', fontWeight: '800', letterSpacing: '1.5px', textTransform: 'uppercase', color: '#a855f7', margin: '0 0 12px 0' }}>Free Baseline Pouch</h3>
                            <div style={{ fontSize: '28px', fontWeight: '900', color: '#ffffff', marginBottom: '8px' }}>FREE</div>
                            <p style={{ fontSize: '11px', color: '#94a3b8', margin: '0 0 24px 0', lineHeight: '1.4' }}>Essential baseline parameters built for simple standalone community hubs.</p>
                            <ul style={{ textAlign: 'left', fontSize: '11px', color: '#cbd5e1', paddingLeft: 0, listStyleType: 'none', margin: '0 0 32px 0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                <li>✅ 1 Server Link Limit</li> <li>✅ Core Economy & Casino Tables</li> <li>✅ Basic /stats & /leaderboard</li> <li>❌ High-Velocity Log Ingestion</li> <li>❌ RCON & Virtual Garages</li>
                            </ul>
                        </div>
                        <button onClick={(e) => { e.stopPropagation(); alert("🎉 Free Baseline Pouch allocated!"); }} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid rgba(168,85,247,0.4)', backgroundColor: activeTier.startsWith('free') ? '#a855f7' : '#140c24', color: '#ffffff', fontWeight: '700', fontSize: '11px', cursor: 'pointer' }}>Deploy Free</button>
                    </div>

                    <div style={{ backgroundColor: '#0a0515', border: activeTier.startsWith('standard') ? '2px solid #ca8a04' : '1px solid #1f113a', borderRadius: '24px', padding: '32px 16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', cursor: 'pointer' }} onClick={() => setActiveTier(activeTier.includes('_mo') ? 'standard_mo' : 'standard_yr')}>
                        <div>
                            <h3 style={{ fontSize: '13px', fontWeight: '800', letterSpacing: '1.5px', textTransform: 'uppercase', color: '#ca8a04', margin: '0 0 12px 0' }}>Tactical Standard Node</h3>
                            <div style={{ fontSize: '28px', fontWeight: '900', color: '#ffffff', marginBottom: '8px' }}>
                                {activeTier.includes('_mo') ? '$5.99' : '$59.99'}
                                <span style={{ fontSize: '12px', color: '#64748b' }}>{activeTier.includes('_mo') ? '/mo' : '/yr'}</span>
                            </div>
                            <p style={{ fontSize: '11px', color: '#94a3b8', margin: '0 0 24px 0', lineHeight: '1.4' }}>1 Server Included (+$5/mo per extra server). Real-time killfeeds, bounties, and clan wars.</p>
                            <ul style={{ textAlign: 'left', fontSize: '11px', color: '#cbd5e1', paddingLeft: 0, listStyleType: 'none', margin: '0 0 32px 0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                <li>✅ 1 Server Included (+$5/extra)</li> <li>✅ High-Velocity LogSyncWorker</li> <li>✅ Zombie & Killstreak Rewards</li> <li>✅ BountyHub & Clan Wars</li> <li>❌ RCON & Virtual Garages</li>
                            </ul>
                        </div>
                        <button onClick={(e) => { e.stopPropagation(); if (activeTier.includes('_mo')) { handlePlanCheckout('tactical_standard_monthly', 599); } else { handlePlanCheckout('tactical_standard_annual', 5999); } }} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid rgba(202,138,4,0.4)', backgroundColor: activeTier.startsWith('standard') ? '#ca8a04' : '#140c24', color: '#ffffff', fontWeight: '700', fontSize: '11px', cursor: 'pointer' }}>
                            {activeTier.includes('_mo') ? 'Select Standard' : 'Deploy Annual Pass'}
                        </button>
                    </div>
                    <div style={{ backgroundColor: '#0a0515', border: activeTier.startsWith('premium') ? '2px solid #eab308' : '1px solid #1f113a', borderRadius: '24px', padding: '32px 16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', cursor: 'pointer' }} onClick={() => setActiveTier(activeTier.includes('_mo') ? 'premium_mo' : 'premium_yr')}>
                        <div>
                            <h3 style={{ fontSize: '13px', fontWeight: '800', letterSpacing: '1.5px', textTransform: 'uppercase', color: '#eab308', margin: '0 0 12px 0' }}>Elite Systems Matrix</h3>
                            <div style={{ fontSize: '28px', fontWeight: '900', color: '#ffffff', marginBottom: '8px' }}>
                                {activeTier.includes('_mo') ? '$14.99' : '$149.99'}
                                <span style={{ fontSize: '12px', color: '#64748b' }}>{activeTier.includes('_mo') ? '/mo' : '/yr'}</span>
                            </div>
                            <p style={{ fontSize: '11px', color: '#94a3b8', margin: '0 0 24px 0', lineHeight: '1.4' }}>Up to 3 Servers Included (+$5/mo per extra server). RCON sockets, anti-cheat hardware bans, and REST APIs.</p>
                            <ul style={{ textAlign: 'left', fontSize: '11px', color: '#cbd5e1', paddingLeft: 0, listStyleType: 'none', margin: '0 0 32px 0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                <li>✅ Up to 3 Servers (+$5/extra)</li> <li>✅ Virtual Parking Garages (/garage)</li> <li>✅ High-Clearance Overwatch Toolkit</li> <li>✅ 6 Frontend Web REST API Endpoints</li> <li>✅ Full Background Cron Daemons</li>
                            </ul>
                        </div>
                        <button onClick={(e) => { e.stopPropagation(); if (activeTier.includes('_mo')) { handlePlanCheckout('elite_systems_monthly', 1499); } else { handlePlanCheckout('elite_systems_annual', 14999); } }} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid rgba(234,179,8,0.4)', backgroundColor: activeTier.startsWith('premium') ? '#eab308' : '#140c24', color: '#000000', fontWeight: '850', fontSize: '11px', cursor: 'pointer' }}>
                            {activeTier.includes('_mo') ? 'Select Elite Matrix' : 'Deploy Annual Pass'}
                        </button>
                    </div>
                </div>
            </main>
            <footer style={{ width: '100%', textAlign: 'center', padding: '40px 24px', borderTop: '1px solid rgba(168,85,247,0.1)', backgroundColor: '#030107', boxSizing: 'border-box' }}>
                <p style={{ fontSize: '10px', letterSpacing: '2.5px', textTransform: 'uppercase', color: '#4b5563', margin: 0, fontWeight: '500' }}>© 2026 DARKBLITZ SYSTEMS ENGINEERING • DEPLOYED MULTI-GAME ADMINISTRATIVE NETWORKS</p>
            </footer>
        </div>
    );
}
