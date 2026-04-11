'use client';

import { useEffect, useState } from 'react';

export default function LeadsDashboard() {
    const [leads, setLeads] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchLeads();
    }, []);

    const fetchLeads = async () => {
        try {
            const res = await fetch('/api/leads');
            const data = await res.json();
            setLeads(data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-black text-white p-10 font-sans">
            <div className="max-w-6xl mx-auto space-y-8">
                <div className="flex justify-between items-center border-b border-white/10 pb-6">
                    <h1 className="text-3xl font-black tracking-tighter">LEAD GENERATION DASHBOARD</h1>
                    <button onClick={fetchLeads} className="bg-white/5 hover:bg-white/10 px-4 py-2 rounded-lg border border-white/10 text-xs font-bold transition-all">REFRESH</button>
                </div>

                {loading ? (
                    <p className="text-zinc-500 animate-pulse">Fetching leads from TiDB Cloud...</p>
                ) : (
                    <div className="overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.02]">
                        <table className="w-full text-left">
                            <thead className="bg-white/5 text-zinc-500 text-[10px] uppercase font-black tracking-widest border-b border-white/10">
                                <tr>
                                    <th className="p-6">Name</th>
                                    <th className="p-6">Details</th>
                                    <th className="p-6">Phone</th>
                                    <th className="p-6">Status</th>
                                    <th className="p-6">Time</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {leads.map((lead: any) => (
                                    <tr key={lead.id} className="hover:bg-white/[0.03] transition-all">
                                        <td className="p-6 font-bold">{lead.name}</td>
                                        <td className="p-6 text-zinc-400 max-w-md truncate">{lead.details}</td>
                                        <td className="p-6 text-blue-400 font-mono">{lead.phone || 'N/A'}</td>
                                        <td className="p-6">
                                            <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${
                                                lead.status === 'closed' ? 'bg-green-500/20 text-green-400' : 'bg-blue-500/20 text-blue-400'
                                            }`}>
                                                {lead.status}
                                            </span>
                                        </td>
                                        <td className="p-6 text-zinc-500 text-xs">{new Date(lead.created_at).toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
