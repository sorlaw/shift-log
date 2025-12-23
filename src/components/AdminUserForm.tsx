import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { supabase } from '../lib/supabaseClient';
import { UserPlus, Loader2, User, Lock, X } from 'lucide-react';

interface Props {
    onClose: () => void;
}

export const AdminUserForm: React.FC<Props> = ({ onClose }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [fullName, setFullName] = useState('');
    const [loading, setLoading] = useState(false);
    const [fetchingOrg, setFetchingOrg] = useState(true);
    const [orgDetails, setOrgDetails] = useState<{ id: string, slug: string, name: string } | null>(null);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    useEffect(() => {
        fetchOrgDetails();
    }, []);

    const fetchOrgDetails = async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error("Not authenticated");

            // Get Admin's Org ID
            const { data: profile } = await supabase
                .from('profiles')
                .select('organization_id')
                .eq('id', user.id)
                .single();

            if (!profile?.organization_id) throw new Error("You are not part of an organization");

            // Get Org Slug
            const { data: org } = await supabase
                .from('organizations')
                .select('id, slug, name')
                .eq('id', profile.organization_id)
                .single();

            if (!org) throw new Error("Organization not found");
            setOrgDetails(org);

        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            setMessage({ type: 'error', text: "Failed to load organization details: " + message });
        } finally {
            setFetchingOrg(false);
        }
    };

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!orgDetails) return;

        setLoading(true);
        setMessage(null);

        try {
            // Generate pseudo-email
            // Format: username.org-slug@shiftlog.com
            // Flatten structure to avoid validation errors with subdomains
            const email = `${username}.${orgDetails.slug}@shiftlog.com`;

            // Create a temporary client that DOES NOT persist the session
            const tempSupabase = createClient(
                import.meta.env.VITE_SUPABASE_URL,
                import.meta.env.VITE_SUPABASE_ANON_KEY,
                {
                    auth: {
                        persistSession: false,
                        autoRefreshToken: false,
                        detectSessionInUrl: false
                    }
                }
            );

            const { error: signUpError, data } = await tempSupabase.auth.signUp({
                email,
                password,
            });

            if (signUpError) throw signUpError;

            if (data.user) {
                // Must insert profile using the MAIN client (Admin's session)
                const { error: profileError } = await supabase
                    .from('profiles')
                    .insert({
                        id: data.user.id,
                        organization_id: orgDetails.id,
                        username: username,
                        full_name: fullName,
                        role: 'employee',
                        updated_at: new Date().toISOString()
                    });

                if (profileError) {
                    console.error("Profile creation failed", profileError);
                    setMessage({ type: 'error', text: 'User created but profile failed. ' + profileError.message });
                } else {
                    setMessage({ type: 'success', text: `Successfully registered ${fullName} (${username})!` });
                    // Clear form
                    setUsername('');
                    setPassword('');
                    setFullName('');
                    // Close modal after a short delay
                    setTimeout(() => {
                        onClose();
                    }, 1500);
                }
            }
        } catch (err: unknown) {
            console.error(err);
            const message = err instanceof Error ? err.message : "Unknown error";
            setMessage({ type: 'error', text: message });
        } finally {
            setLoading(false);
        }
    };

    if (fetchingOrg) {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                <div className="bg-white p-6 rounded-2xl">
                    <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                </div>
            </div>
        )
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 w-full max-w-sm relative animate-in zoom-in-50 duration-200">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors bg-gray-50 p-1 rounded-full"
                >
                    <X className="h-5 w-5" />
                </button>

                <div className="flex items-center gap-3 mb-6">
                    <div className="bg-blue-100 p-2.5 rounded-xl text-blue-600 shrink-0">
                        <UserPlus className="h-6 w-6" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-gray-900">Add Employee</h2>
                        <p className="text-sm text-gray-500">{orgDetails?.name}</p>
                    </div>
                </div>


                {message && (
                    <div className={`mb-4 p-3 rounded-xl border text-sm ${message.type === 'success' ? 'bg-green-50 text-green-700 border-green-100' : 'bg-red-50 text-red-700 border-red-100'
                        }`}>
                        {message.text}
                    </div>
                )}

                <form onSubmit={handleRegister} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <User className="h-5 w-5 text-gray-400" />
                            </div>
                            <input
                                type="text"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                                placeholder="e.g. Siti Nurhaliza"
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <User className="h-5 w-5 text-gray-400" />
                            </div>
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s/g, ''))}
                                className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                                placeholder="e.g. sitinur"
                                required
                                pattern="[a-z0-9._-]+"
                                title="Lowercase letters, numbers, dots, underscores, or hyphens only"
                            />
                        </div>
                        <p className="mt-1 text-xs text-gray-500">
                            Login ID: <span className="font-mono bg-gray-50 px-1 rounded">{username || '...'}</span>
                            (at {orgDetails?.slug})
                        </p>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Lock className="h-5 w-5 text-gray-400" />
                            </div>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                                placeholder="••••••••"
                                required
                                minLength={6}
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full flex justify-center items-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                    >
                        {loading ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                Creating Account...
                            </>
                        ) : (
                            <>
                                <UserPlus className="h-4 w-4 mr-2" />
                                Create Account
                            </>
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
};
