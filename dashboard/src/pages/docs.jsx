import React, {
    useState
} from 'react';
import Layout from '../Layout';
import {
    jsPDF
} from 'jspdf';

export default function DocumentationPage() {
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
            desc: "• /balance - Wallet balances checks.\n" +
                "• /deposit - Vault cash reserves movement.\n" +
                "• /withdraw - Liquidate vault savings.\n" +
                "• /work - Guaranteed labor cash payout.\n" +
                "• /slut - High risk freelance scavenging.\n" +
                "• /crime - Felony bank heists.",
            modules: [
                { cmd: "/balance", effect: "Queries pocket funding balances data rows." },
                { cmd: "/deposit", effect: "Shifts loose wallet cash into vaults rows." },
                { cmd: "/withdraw", effect: "Extract capital out of your savings vaults." },
                { cmd: "/pay", effect: "Processes secure wire transaction lines." },
                { cmd: "/work", effect: "Guaranteed safe capital labor payouts loop." },
                { cmd: "/slut", effect: "Street scavenging check yielding sudden losses." },
                { cmd: "/crime", effect: "High risk heist returning bank windfalls." }
            ]
        },
        casino: {
            title: "🎰 WAGERHUB CASINO SUITE",
            tagline: "Fair Reels Matrix",
            desc: "• /slots spin - Standard line wheel slot.\n" +
                "• /slots hyper - x5 macros loop.\n" +
                "• /blackjack - Interactive table dealer room.\n" +
                "• /roulette - Quadrants bet configuration logging.",
            modules: [
                { cmd: "/slots spin", effect: "Wager pocket capital matching threshold caps." },
                { cmd: "/slots hyper", effect: "Fires 5 slot rounds at computational speeds." },
                { cmd: "/slots mega", effect: "High stakes lines drawing progressive pools." },
                { cmd: "/blackjack", effect: "Launches cards dealer loop tracking hits." },
                { cmd: "/roulette", effect: "Quadrant bet configuration logs alerts." },
                { cmd: "/wheel", effect: "Wager funds for a chance to drop crates." }
            ]
        },
        killfeed: {
            title: "🩸 CASUALTY TELEMETRY FEED",
            tagline: "Stream Ingest Parser",
            desc: "• PvP Filtering - Strips raw damage padding.\n" +
                "• Environment - Decouples suicide bleeding logs.\n" +
                "• Hitbox Parser - Evaluates brain headshots.\n" +
                "• /kd - Public performance profile tracking sheets.",
            modules: [
                { cmd: "/kd", effect: "Returns active killstreaks profile charts." },
                { cmd: "/stats", effect: "Renders multi-page performance scorecards." },
                { cmd: "/leaderboard", effect: "Queries global economy net assets rankings." },
                { cmd: "/set-killfeed", effect: "Staff option anchoring log channel lines." },
                { cmd: "/set-bounty", effect: "Pool cash sums targeting server user IDs." }
            ]
        },
        factions: {
            title: "🔱 FACTION SYSTEMS CORE",
            tagline: "Fortress Land Claims",
            desc: "• /faction claim - Lock quad sector map blocks.\n" +
                "• /faction treasury - Hourly collected land taxes.\n" +
                "• /faction upgrade - Scale defense shields rows.\n" +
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
            desc: "• /shop view - Full item price inventory sheets.\n" +
                "• /shop buy - Queue restart drops payloads.\n" +
                "• /shop sell - Pawnshop 35% liquid cash returns.\n" +
                "• /shop scrap - Dismantle firearms firearms.",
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
                "• Safezone Bans - Instant console attacker bans.\n" +
                "• Combat Logs - WARNING card disconnecting loops.\n" +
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
            desc: "• /ticket - private support text lanes route.\n" +
                "• /report - Administrative emergency flare logs.\n" +
                "• /garage park - Store safezone vehicles datasets.\n" +
                "• /garage retrieve - RCON vehicle actors spawn.",
            modules: [
                { cmd: "/ticket", effect: "Auto provisions channel overwrite lanes cleanly." },
                { cmd: "/report", effect: "Fires flares straight to hidden staff monitors." },
                { cmd: "/garage park", effect: "Saves vehicle actors data inside safezones." },
                { cmd: "/garage retrieve", effect: "Materializes saved vehicle database rows to coords map." },
                { cmd: "/inventory", effect: "Queries saved virtual item storage crates logs." },
                { cmd: "/target", effect: "Pins sniper tracking scopes for popup distance." }
            ]
        }
    };
    const handleManualDownload = () => {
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
        appendLine('/register link', 'Connect platform gaming profile characters identifiers.');
        appendLine('/register location', 'Pin hidden map grid coordinate lines anchors.');
        appendLine('/balance', 'Queries pocket cash funding ledger vaults records balances.');
        appendLine('/work', 'Guaranteed low risk labor cash rewards loop with cooldown.');
        appendLine('/slut', 'High risk street scavenging check returning cash or asset loss.');
        appendLine('/crime', 'Felony bank heist simulation mapping entries with jail penalties.');
        appendLine('/deposit', 'Shift loose wallet money straight into bank vault saving entries.');
        appendLine('/withdraw', 'Extract funds out of safe server treasury arrays back to pockets.');
        doc.save('DarkBlitz_Manual.pdf');
    };
    return (
        <Layout>
            <div className="min-h-screen bg-slate-950 text-slate-100 font-sans p-6 md:p-12">
                <div className="max-w-5xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-800 pb-6 mb-12 gap-4">
                    <div>
                        <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-purple-400 to-indigo-400 bg-clip-text text-transparent">Ecosystem Operations Index Manual</h1>
                        <p className="text-slate-400 text-sm mt-1">Step-by-step user instruction manuals synchronized live across multi-tenant database clusters.</p>
                    </div>
                    <button onClick={handleManualDownload} className="bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm px-5 py-2.5 rounded-xl shadow-lg shadow-purple-900/20 transition-colors shrink-0">
                        📥 Download User Guide (.pdf)
                    </button>
                </div>
                <div className="max-w-5xl mx-auto space-y-10">
                    {Object.keys(featuresDetail).map((key) => (
                        <div key={key} className="bg-slate-900/40 border border-slate-800/60 rounded-xl p-6 shadow-xl text-left">
                            <h2 className="text-xl font-bold text-white mb-2">{featuresDetail[key].title}</h2>
                            <p className="text-xs font-bold text-amber-500 tracking-wider mb-4 uppercase">{featuresDetail[key].tagline}</p>
                            <p className="text-sm text-slate-300 leading-relaxed mb-6">{featuresDetail[key].desc}</p>
                            <div className="border-t border-slate-800/80 pt-4 space-y-3">
                                {featuresDetail[key].modules.map((mod, i) => (
                                    <div key={i} className="bg-slate-950 border border-slate-900 rounded-lg p-4 font-mono text-xs flex flex-col gap-1">
                                        <code className="text-rose-400 font-bold">{mod.cmd}</code>
                                        <span className="text-slate-400 font-sans">{mod.effect}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </Layout>
    );
}
