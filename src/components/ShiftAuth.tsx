import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { Lock, Building2, User, Loader2, UserPlus, LogIn, Briefcase } from 'lucide-react';

export const ShiftAuth: React.FC = () => {
    // Mode toggles
    const [isSignUp, setIsSignUp] = useState(false);

    // Form Fields
    const [bizName, setBizName] = useState('');     // Signup only
    const [bizCode, setBizCode] = useState('');     // Login & Signup
    const [fullName, setFullName] = useState('');   // Signup only
    const [username, setUsername] = useState('');   // Login & Signup
    const [password, setPassword] = useState('');   // Login & Signup

    // UI State
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);

    // Load saved business code
    useEffect(() => {
        const savedCode = localStorage.getItem('shiftlog_biz_code');
        if (savedCode) setBizCode(savedCode);
    }, []);

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setSuccessMsg(null);

        try {
            // Validate Basic Inputs
            if (!bizCode || !username || !password) {
                throw new Error("Please fill in all required fields.");
            }

            const safeBizCode = bizCode.toLowerCase().trim().replace(/\s+/g, '-');
            const safeUsername = username.toLowerCase().trim().replace(/\s+/g, '');
            // Flatten the email to avoid subdomain validation issues
            const email = `${safeUsername}.${safeBizCode}@shiftlog.com`;

            if (isSignUp) {
                // --- SIGN UP FLOW (For New Owners) ---
                if (!bizName || !fullName) {
                    throw new Error("Business Name and Full Name are required for registration.");
                }

                if (password.length < 6) {
                    throw new Error("Password must be at least 6 characters.");
                }

                // 1. Sign Up User
                const { data: authData, error: signUpError } = await supabase.auth.signUp({
                    email,
                    password,
                });

                if (signUpError) throw signUpError;
                if (!authData.user) throw new Error("Registration failed.");

                // CRITICAL CHECK: If Supabase "Confirm Email" is ON, session will be null.
                if (!authData.session) {
                    throw new Error("Registration successful, BUT cannot login automatically. Please disable 'Confirm Email' in Supabase Auth Settings and try again (delete this user first).");
                }

                const userId = authData.user.id;

                // 2. Create Organization
                // We use select() to get the ID back immediately
                const { data: orgData, error: orgError } = await supabase
                    .from('organizations')
                    .insert({
                        name: bizName,
                        slug: safeBizCode,
                    })
                    .select()
                    .single();

                if (orgError) {
                    // Cleanup user if org creation fails to avoid orphaned accounts (optional, but good practice)
                    // limit: can't easily delete user from client side. 
                    if (orgError.code === '23505') { // Unique violation
                        throw new Error(`Business code '${safeBizCode}' is already taken. Please choose another.`);
                    }
                    throw orgError;
                }

                // 3. Create Profile (As Owner)
                const { error: profileError } = await supabase
                    .from('profiles')
                    .insert({
                        id: userId,
                        organization_id: orgData.id,
                        username: safeUsername,
                        full_name: fullName,
                        role: 'owner',
                        updated_at: new Date().toISOString(),
                    });

                if (profileError) throw profileError;

                setSuccessMsg("Business created successfully! logging you in...");

                // Auto-login or just let them login? 
                // Since supabase.auth.signUp usually expects email confirmation if enabled, 
                // but for our fake emails we hopefully disabled confirm.
                // If auto-confirm is on, they are already logged in (session established).
                // The onAuthStateChange in App.tsx should catch this.

            } else {
                // --- LOGIN FLOW (For Everyone) ---
                const { error: signInError } = await supabase.auth.signInWithPassword({
                    email,
                    password,
                });

                if (signInError) {
                    if (signInError.message === 'Invalid login credentials') {
                        throw new Error("Invalid Credentials. Check your Business Code, Username, and Password.");
                    }
                    throw signInError;
                }

                // Remember valid business code
                localStorage.setItem('shiftlog_biz_code', safeBizCode);
            }

        } catch (err: unknown) {
            console.error("Auth Error:", err);
            const message = err instanceof Error ? err.message : "An unexpected error occurred.";
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen px-4 bg-slate-50">
            <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">

                {/* Header */}
                <div className="bg-blue-600 p-6 text-center">
                    <h1 className="text-2xl font-bold text-white flex items-center justify-center gap-2">
                        <Briefcase className="w-6 h-6 text-blue-200" />
                        Shift Log
                    </h1>
                    <p className="text-blue-100 text-sm mt-1">
                        {isSignUp ? 'Launch your Digital Workspace' : 'Welcome back, Team!'}
                    </p>
                </div>

                <div className="p-6">
                    {/* Error / Success Messages */}
                    {error && (
                        <div className="mb-5 p-3 bg-red-50 text-red-700 text-sm rounded-lg border border-red-100 flex items-start gap-2">
                            <span className="shrink-0 mt-0.5">⚠️</span>
                            {error}
                        </div>
                    )}
                    {successMsg && (
                        <div className="mb-5 p-3 bg-green-50 text-green-700 text-sm rounded-lg border border-green-100">
                            {successMsg}
                        </div>
                    )}

                    <form onSubmit={handleAuth} className="space-y-4">

                        {isSignUp && (
                            <div className="animate-in slide-in-from-top-2 duration-300">
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Business Name</label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <Briefcase className="h-4 w-4 text-slate-400" />
                                    </div>
                                    <input
                                        type="text"
                                        value={bizName}
                                        onChange={(e) => setBizName(e.target.value)}
                                        className="block w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm"
                                        placeholder="e.g. Kopi Kenangan"
                                        required={isSignUp}
                                    />
                                </div>
                            </div>
                        )}

                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">
                                {isSignUp ? 'Create Business Code' : 'Business Code'}
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Building2 className="h-4 w-4 text-slate-400" />
                                </div>
                                <input
                                    type="text"
                                    value={bizCode}
                                    onChange={(e) => setBizCode(e.target.value)}
                                    className="block w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm font-mono text-slate-700 placeholder:font-sans"
                                    placeholder={isSignUp ? "e.g. kopi-kenangan" : "Enter business code"}
                                    required
                                />
                            </div>
                            {isSignUp && <p className="text-[10px] text-slate-400 mt-1">Unique ID for your team login (no spaces).</p>}
                        </div>

                        {isSignUp && (
                            <div className="animate-in slide-in-from-top-2 duration-300">
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">My Full Name</label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <User className="h-4 w-4 text-slate-400" />
                                    </div>
                                    <input
                                        type="text"
                                        value={fullName}
                                        onChange={(e) => setFullName(e.target.value)}
                                        className="block w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm"
                                        placeholder="e.g. Budi Santoso"
                                        required={isSignUp}
                                    />
                                </div>
                            </div>
                        )}

                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Username</label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <User className="h-4 w-4 text-slate-400" />
                                </div>
                                <input
                                    type="text"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    className="block w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm"
                                    placeholder="e.g. admin or employee1"
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Password</label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Lock className="h-4 w-4 text-slate-400" />
                                </div>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="block w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm"
                                    placeholder="••••••••"
                                    required
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className={`w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-bold text-white transition-all active:scale-[0.98] ${isSignUp
                                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700'
                                : 'bg-slate-900 hover:bg-slate-800'
                                }`}
                        >
                            {loading ? (
                                <Loader2 className="h-5 w-5 animate-spin" />
                            ) : (
                                isSignUp ? (
                                    <>Create Business <UserPlus className="ml-2 w-4 h-4" /></>
                                ) : (
                                    <>Sign In <LogIn className="ml-2 w-4 h-4" /></>
                                )
                            )}
                        </button>
                    </form>

                    {/* Toggle Mode */}
                    <div className="mt-6 pt-5 border-t border-slate-100 text-center">
                        <p className="text-slate-500 text-xs mb-2">
                            {isSignUp ? 'Already registered?' : 'Starting a new business?'}
                        </p>
                        <button
                            type="button"
                            onClick={() => {
                                setIsSignUp(!isSignUp);
                                setError(null);
                                setSuccessMsg(null);
                                // Clear Sign up specific fields
                                if (!isSignUp) {
                                    setBizName('');
                                    setFullName('');
                                }
                            }}
                            className="text-sm font-bold text-blue-600 hover:text-blue-700 hover:underline transition-colors"
                        >
                            {isSignUp ? 'Login to Existing Account' : 'Register New Business'}
                        </button>
                    </div>
                </div>
            </div>

            <p className="mt-8 text-center text-[10px] text-slate-400 uppercase tracking-wider">
                &copy; {new Date().getFullYear()} Shift Log System
            </p>
        </div>
    );
};
