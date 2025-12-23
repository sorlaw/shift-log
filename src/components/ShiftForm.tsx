import React, { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { uploadToCloudinary } from '../utils/uploadToCloudinary';
import { Camera, Save, Loader2, FileText } from 'lucide-react';

interface ShiftFormProps {
    onSuccess: () => void;
}

export const ShiftForm: React.FC<ShiftFormProps> = ({ onSuccess }) => {
    const [cashAmount, setCashAmount] = useState('');
    const [notes, setNotes] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [needsProfile, setNeedsProfile] = useState(false);
    const [fullName, setFullName] = useState('');
    const [orgId, setOrgId] = useState<string | null>(null);
    const [savingProfile, setSavingProfile] = useState(false);

    // Check profile on mount
    React.useEffect(() => {
        checkProfile();
    }, []);

    const checkProfile = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
            const { data, error } = await supabase
                .from('profiles')
                .select('full_name, organization_id')
                .eq('id', user.id)
                .single();

            if (error && error.code !== 'PGRST116') { // PGRST116 is "Row not found"
                console.error("Error checking profile", error);
            }

            if (data?.organization_id) {
                setOrgId(data.organization_id);
            }

            // If no profile or no name, show prompt
            if (!data || !data.full_name) {
                setNeedsProfile(true);
            }
        }
    };

    const handleSaveProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        setSavingProfile(true);
        setError(null);

        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error("No user found");

            // We do NOT update organization_id here, assuming it's set by Admin or OrgSetup
            const { error } = await supabase
                .from('profiles')
                .upsert({
                    id: user.id,
                    full_name: fullName,
                    updated_at: new Date().toISOString(),
                });

            if (error) throw error;

            setNeedsProfile(false);
            onSuccess(); // Refresh history to show name potentially?
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to save profile";
            setError(message);
        } finally {
            setSavingProfile(false);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const selectedFile = e.target.files[0];
            setFile(selectedFile);
            setPreviewUrl(URL.createObjectURL(selectedFile));
        }
    };

    if (needsProfile) {
        return (
            <div className="bg-white rounded-xl shadow-sm border border-yellow-200 p-5 mb-6 bg-yellow-50">
                <h2 className="text-lg font-bold text-yellow-800 mb-2">Welcome! Setup Needed</h2>
                <p className="text-gray-600 mb-4 text-sm">Please set your display name to continue.</p>

                {error && (
                    <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm rounded-lg border border-red-100">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSaveProfile} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                        <input
                            type="text"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            className="block w-full px-3 py-3 border border-gray-300 rounded-lg focus:ring-yellow-500 focus:border-yellow-500"
                            placeholder="e.g. Budi Santoso"
                            required
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={savingProfile}
                        className="w-full py-3 bg-yellow-600 text-white rounded-lg font-bold hover:bg-yellow-700 transition"
                    >
                        {savingProfile ? 'Saving...' : 'Start Reporting'}
                    </button>
                </form>
            </div>
        );
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file) {
            setError('Please take a photo evidence');
            return;
        }

        if (!orgId) {
            setError('Organization ID missing. Please refresh or contact admin.');
            return;
        }

        setUploading(true);
        setError(null);

        try {
            // 1. Upload to Cloudinary
            const photoUrl = await uploadToCloudinary(file);

            // 2. Get User
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error('User not authenticated');

            // 3. Insert into Supabase
            const { error: dbError } = await supabase.from('shift_logs').insert({
                user_id: user.id,
                organization_id: orgId,
                cash_amount: parseFloat(cashAmount.replace(/\./g, '')),
                cash_photo_url: photoUrl,
                notes: notes,
            });

            if (dbError) throw dbError;

            // Reset Form
            setCashAmount('');
            setNotes('');
            setFile(null);
            setPreviewUrl(null);
            onSuccess();

        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'An unexpected error occurred';
            setError(message);
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 mb-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">New Handover Log</h2>

            {error && (
                <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm rounded-lg border border-red-100">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">

                {/* Cash Amount */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Cash in Drawer
                    </label>
                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <span className="text-gray-500 font-medium">Rp</span>
                        </div>
                        <input
                            type="text"
                            inputMode="numeric"
                            value={cashAmount}
                            onChange={(e) => {
                                const value = e.target.value.replace(/[^0-9]/g, '');
                                const formatted = new Intl.NumberFormat('id-ID').format(Number(value));
                                setCashAmount(value ? formatted : '');
                            }}
                            className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-lg"
                            placeholder="0"
                            required
                        />
                    </div>
                </div>

                {/* Evidence Photo */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Evidence Photo
                    </label>
                    <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:bg-gray-50 transition-colors relative cursor-pointer">
                        <div className="space-y-1 text-center">
                            {previewUrl ? (
                                <div className="relative">
                                    <img
                                        src={previewUrl}
                                        alt="Preview"
                                        className="max-h-48 mx-auto rounded-md object-contain"
                                    />
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            setFile(null);
                                            setPreviewUrl(null);
                                        }}
                                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md"
                                    >
                                        <span className="sr-only">Remove</span>
                                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <Camera className="mx-auto h-12 w-12 text-gray-400" />
                                    <div className="flex text-sm text-gray-600 flex-col items-center">
                                        <span className="font-medium text-blue-600 hover:text-blue-500">
                                            Tap to take photo
                                        </span>
                                        <p className="pl-1">or upload file</p>
                                    </div>
                                </>
                            )}
                        </div>
                        <input
                            type="file"
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            accept="image/*"
                            capture="environment"
                            onChange={handleFileChange}
                        />
                    </div>
                </div>

                {/* Notes */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Notes / Stock Check
                    </label>
                    <div className="relative">
                        <div className="absolute top-3 left-3 pointer-events-none">
                            <FileText className="h-5 w-5 text-gray-400" />
                        </div>
                        <textarea
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            rows={3}
                            className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                            placeholder="Any issues or stock updates..."
                        />
                    </div>
                </div>

                {/* Submit Button */}
                <button
                    type="submit"
                    disabled={uploading}
                    className="w-full flex items-center justify-center py-4 px-4 border border-transparent rounded-lg shadow-sm text-base font-bold text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-[0.98]"
                >
                    {uploading ? (
                        <>
                            <Loader2 className="h-5 w-5 animate-spin mr-2" />
                            Saving...
                        </>
                    ) : (
                        <>
                            <Save className="h-5 w-5 mr-2" />
                            Submit Report
                        </>
                    )}
                </button>
            </form>
        </div>
    );
};
