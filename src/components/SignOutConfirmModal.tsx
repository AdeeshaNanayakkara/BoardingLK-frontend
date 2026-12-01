"use client";

import React from "react";
import { Loader2, LogOut, X } from "lucide-react";

interface SignOutConfirmModalProps {
  isOpen: boolean;
  loading?: boolean;
  userEmail?: string;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
}

/** Confirmation popup displayed before signing out of BoardingLK. */
export default function SignOutConfirmModal({
  isOpen,
  loading = false,
  userEmail,
  onCancel,
  onConfirm,
}: SignOutConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="signout-dialog-title"
        className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-[#e5e8ef] relative text-left text-[#393a47]"
      >
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          aria-label="Cancel sign out"
          className="absolute top-4 right-4 text-[#818181] hover:text-[#162b83] p-1 rounded-full hover:bg-gray-100 transition-colors disabled:opacity-50"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
            <LogOut className="w-5 h-5" />
          </div>
          <div>
            <h3
              id="signout-dialog-title"
              className="font-montserrat font-extrabold text-base text-[#3d3234]"
            >
              Sign Out?
            </h3>
            {userEmail && (
              <p className="text-[11px] font-lato text-[#818181] truncate max-w-[210px]">
                {userEmail}
              </p>
            )}
          </div>
        </div>

        <p className="text-xs font-lato text-[#626262] leading-relaxed mb-5">
          Are you sure you want to sign out of your BoardingLK account?
        </p>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 rounded-xl border border-[#e5e8ef] text-xs font-montserrat font-bold text-[#626262] hover:bg-[#f8f9fc] transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-montserrat font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer"
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {loading ? "Signing Out..." : "Sign Out"}
          </button>
        </div>
      </div>
    </div>
  );
}
