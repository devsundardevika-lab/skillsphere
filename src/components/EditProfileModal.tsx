import React, { useState } from "react";
import { X, User, Mail, Lock, ShieldAlert, GraduationCap, Award, Check, RefreshCw, Sparkles } from "lucide-react";
import { User as UserType } from "../types";
import { apiRequest, setAuthToken } from "../lib/api";

interface EditProfileModalProps {
  user: UserType;
  isOpen: boolean;
  onClose: () => void;
  onUserUpdate: (updatedUser: UserType) => void;
}

export default function EditProfileModal({
  user,
  isOpen,
  onClose,
  onUserUpdate,
}: EditProfileModalProps) {
  // Form states initialized from active user properties
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [password, setPassword] = useState("");

  // Status handlers
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccess(false);

    try {
      // Force "mentor" role to ensure full instructional privileges are synchronized in the backend too
      const payload: any = { name, email, role: "mentor" };
      if (password.trim()) {
        payload.password = password.trim();
      }

      const response = await apiRequest("/auth/profile", {
        method: "PUT",
        body: JSON.stringify(payload),
      });

      if (response && response.token && response.user) {
        // Hydrate local token & trigger global context update
        setAuthToken(response.token);
        onUserUpdate(response.user);
        setSuccess(true);
        setTimeout(() => {
          onClose();
          setSuccess(false);
          setPassword("");
        }, 1500);
      } else {
        throw new Error("Invalid response format received from server.");
      }
    } catch (err: any) {
      console.error("Profile change failed:", err);
      setErrorMsg(err.message || "An unexpected error occurred while saving your changes.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop overlay */}
      <div 
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity"
        onClick={() => { if (!loading) onClose(); }}
      />

      {/* Modal Dialogue Card */}
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden transform transition-all duration-300">
        
        {/* Header colored bar indicator */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-sky-500 to-indigo-600 animate-pulse" />

        {/* Dismiss Button */}
        <button
          onClick={onClose}
          disabled={loading}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-40"
          title="Dismiss Window"
          id="btn-close-profile-modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Main Body */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
          <div className="text-left space-y-1">
            <h3 className="text-xl font-extrabold font-display text-slate-900 dark:text-white tracking-tight">
              Edit Account Profile
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-sans">
              Update your personal credentials and select your active curriculum role.
            </p>
          </div>

          {/* Success Banner */}
          {success && (
            <div className="flex items-center gap-3 bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400 p-4 rounded-2xl text-xs font-semibold animate-pulse border border-emerald-500/20 select-none">
              <span className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                <Check className="w-4 h-4" />
              </span>
              <span>Account settings saved successfully! Page reloading...</span>
            </div>
          )}

          {/* Error Banner */}
          {errorMsg && (
            <div className="flex items-start gap-3 bg-rose-50 text-rose-600 dark:bg-rose-950/30 dark:text-rose-400 p-4 rounded-2xl text-xs font-semibold border border-rose-500/20">
              <span className="w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center shrink-0 mt-0.5">
                <ShieldAlert className="w-4 h-4" />
              </span>
              <div className="text-left space-y-0.5">
                <p className="font-extrabold">Update Failed</p>
                <p className="opacity-90 font-sans tracking-tight">{errorMsg}</p>
              </div>
            </div>
          )}

          {/* Text/Credential Inputs */}
          <div className="space-y-4">
            
            {/* Full Name field */}
            <div className="space-y-1.5 text-left">
              <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400">
                Full Name
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="w-4.5 h-4.5" />
                </div>
                <input
                  type="text"
                  required
                  disabled={loading}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter full name"
                  className="w-full text-xs font-medium pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500/80 transition-all disabled:opacity-50"
                  id="profile-edit-name"
                />
              </div>
            </div>

            {/* Email field */}
            <div className="space-y-1.5 text-left">
              <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4.5 h-4.5" />
                </div>
                <input
                  type="email"
                  required
                  disabled={loading}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@university.edu"
                  className="w-full text-xs font-medium pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500/80 transition-all disabled:opacity-50"
                  id="profile-edit-email"
                />
              </div>
            </div>

            {/* Password field */}
            <div className="space-y-1.5 text-left">
              <div className="flex justify-between items-center">
                <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400">
                  Security Password
                </label>
                <span className="text-[9.5px] font-medium text-slate-400 tracking-tight lowercase">
                  (Leave empty to preserve existing)
                </span>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4.5 h-4.5" />
                </div>
                <input
                  type="password"
                  disabled={loading}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full text-xs font-medium pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500/80 transition-all disabled:opacity-50"
                  id="profile-edit-password"
                />
              </div>
            </div>

            {/* Unified Academic Privilege Banner */}
            <div className="space-y-2.5 text-left border border-sky-500/20 dark:border-sky-500/10 p-4.5 rounded-2xl bg-sky-500/5 dark:bg-sky-500/10 select-none">
              <div className="flex items-center gap-2 font-bold text-sky-500 text-xs font-display">
                <Sparkles className="w-4.5 h-4.5 animate-pulse" />
                <span>Unified Academic Status</span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed font-sans">
                You now have **complete Student & Mentor permissions**! You can browse customized courses, submit quiz assignments, track dynamic scoreboard ranks, upload video modules, curate outlines, and schedule peer classrooms synchronously.
              </p>
            </div>

          </div>

          {/* Form Actions footer */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/80">
            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-800 text-slate-505 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-850/60 transition-colors disabled:opacity-40"
              id="btn-cancel-profile-edit"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 rounded-xl text-xs font-bold bg-sky-500 hover:bg-sky-600 text-white shadow-md shadow-sky-500/20 hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center gap-2 min-w-[120px] justify-center disabled:opacity-50"
              id="btn-submit-profile-edit"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
