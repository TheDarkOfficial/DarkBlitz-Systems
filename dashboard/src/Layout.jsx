import React, { useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { useRouter } from 'next/router';

export default function Layout({ children }) {
    const { user, loading, logout } = useAuth();
    const router = useRouter();

    // Universal Route Protection Gatekeeper
    useEffect(() => {
        if (!loading && !user) {
            router.push('/login');
        }
    }, [user, loading, router]);

    if (loading) {
        return <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center font-mono">📡 Resolving Identity Token Handshakes...</div>;
    }

    if (!user) return null;

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row font-sans">
            {/* Left Sidebar Interactive Frame */}
            <aside className="w-full md:w-64 bg-slate-900 border-b md:border-b-0 md:border-r border-slate-800 flex flex-col justify-between shrink-0">
                <div>
                    {/* Brand Banner */}
                    <div className="p-6 border-b border-slate-800">
                        <span className="text-xl font-black bg-gradient-to-r from-purple-400 to-indigo-400 bg-clip-text text-transparent">DarkBlitz SaaS</span>
                        <p className="text-slate-500 text-xxs tracking-widest font-mono uppercase mt-1">Management Hub</p>
                    </div>

                    {/* Navigation Tracks */}
                    <nav className="p-4 flex flex-col gap-1">
                        <button
                            onClick={() => router.push('/')}
                            className={`w-full text-left font-medium text-sm px-4 py-2.5 rounded-xl transition-colors ${router.pathname === '/' ? 'bg-purple-600 text-white shadow-lg shadow-purple-900/20' : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'}`}
                        >
                            🎛️ System Console
                        </button>
                        <button
                            onClick={() => router.push('/billing')}
                            className={`w-full text-left font-medium text-sm px-4 py-2.5 rounded-xl transition-colors ${router.pathname === '/billing' ? 'bg-purple-600 text-white shadow-lg shadow-purple-900/20' : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'}`}
                        >
                            💳 Subscription Plans
                        </button>
                    </nav>
                </div>

                {/* User Session Footer Card */}
                <div className="p-4 border-t border-slate-800 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-sm font-bold text-purple-400 uppercase shrink-0">
                            {user.username?.substring(0, 2)}
                        </div>
                        <div className="truncate">
                            <div className="text-xs font-bold text-white truncate">{user.username}</div>
                            <div className="text-xxs font-mono text-slate-500 tracking-wider">SECURE SHARD</div>
                        </div>
                    </div>
                    <button onClick={logout} className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-950/20 rounded-lg transition-colors" title="Disconnect Session">
                        🚪
                    </button>
                </div>
            </aside>

            {/* Core Workspace Main View Panel */}
            <main className="flex-1 min-w-0 bg-slate-950">
                {children}
            </main>
        </div>
    );
}
