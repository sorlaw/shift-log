import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { Clock, Image as ImageIcon, ExternalLink, User } from 'lucide-react';

interface ShiftLog {
    id: string;
    created_at: string;
    cash_amount: number;
    cash_photo_url: string;
    notes: string;
    user_id: string;
    profiles?: {
        full_name: string | null;
    };
}

export const ShiftHistory: React.FC<{ refreshTrigger: number }> = ({ refreshTrigger }) => {
    const [logs, setLogs] = useState<ShiftLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    useEffect(() => {
        fetchLogs();
    }, [refreshTrigger]);

    const fetchLogs = async () => {
        setLoading(true);
        setErrorMsg(null);
        try {
            // 1. Fetch Logs
            const { data: logsData, error: logsError } = await supabase
                .from('shift_logs')
                .select('*')
                .order('created_at', { ascending: false })
                .limit(20);

            if (logsError) throw logsError;
            if (!logsData || logsData.length === 0) {
                setLogs([]);
                setLoading(false);
                return;
            }

            // 2. Fetch Profiles for these logs
            const userIds = Array.from(new Set(logsData.map(log => log.user_id)));
            const { data: profilesData, error: profilesError } = await supabase
                .from('profiles')
                .select('id, full_name')
                .in('id', userIds);

            if (profilesError) {
                console.error("Error fetching profiles:", profilesError);
                // We don't throw here, just continue without names if profile fetch fails
            }

            // 3. Map profiles to logs
            const profileMap = new Map();
            profilesData?.forEach(p => profileMap.set(p.id, p));

            const joinedLogs = logsData.map(log => ({
                ...log,
                profiles: profileMap.get(log.user_id) || null
            }));

            setLogs(joinedLogs);

        } catch (err: unknown) {
            console.error('Error fetching data:', err);
            const message = err instanceof Error ? err.message : 'Failed to load history';
            setErrorMsg(message);
        } finally {
            setLoading(false);
        }
    };

    if (loading && logs.length === 0) {
        return <div className="text-center py-10 text-gray-500">Loading history...</div>;
    }

    if (errorMsg) {
        return (
            <div className="bg-red-50 p-4 rounded-xl border border-red-100 text-center text-red-600 mb-4">
                <p className="font-semibold">Error loading history</p>
                <p className="text-sm">{errorMsg}</p>
                <button
                    onClick={fetchLogs}
                    className="mt-2 text-xs bg-white border border-red-200 px-3 py-1 rounded-full hover:bg-red-50 transition-colors"
                >
                    Retry
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <h2 className="text-lg font-bold text-gray-900 px-1">Recent History</h2>

            {logs.length === 0 ? (
                <div className="bg-white p-6 rounded-xl border border-gray-100 text-center text-gray-500">
                    No logs found yet.
                </div>
            ) : (
                <div className="space-y-3">
                    {logs.map((log) => (
                        <div key={log.id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col gap-3">
                            <div className="flex justify-between items-start">
                                <div className="flex flex-col gap-1">
                                    <div className="flex items-center text-sm font-medium text-gray-900">
                                        <User className="w-4 h-4 mr-1 text-gray-500" />
                                        {log.profiles?.full_name || 'Unknown User'}
                                    </div>
                                    <div className="flex items-center text-xs text-gray-500 ml-5">
                                        <Clock className="w-3 h-3 mr-1" />
                                        {new Date(log.created_at).toLocaleString('id-ID', {
                                            dateStyle: 'medium',
                                            timeStyle: 'short',
                                        })}
                                    </div>
                                </div>
                                <div className="font-semibold text-green-600 flex items-center">

                                    {new Intl.NumberFormat('id-ID', {
                                        style: 'currency',
                                        currency: 'IDR',
                                        minimumFractionDigits: 0,
                                        maximumFractionDigits: 0
                                    }).format(log.cash_amount)}

                                </div>
                            </div>

                            {log.notes && (
                                <div className="text-sm text-gray-700 bg-gray-50 p-2 rounded">
                                    {log.notes}
                                </div>
                            )}

                            {log.cash_photo_url && (
                                <a
                                    href={log.cash_photo_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-center text-sm text-blue-600 bg-blue-50 py-2 rounded-lg hover:bg-blue-100 transition-colors"
                                >
                                    <ImageIcon className="w-4 h-4 mr-2" />
                                    View Evidence
                                    <ExternalLink className="w-3 h-3 ml-1" />
                                </a>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
