"use client";

import React, { useState } from "react";
import {
  X,
  User as UserIcon,
  Lock,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  LogOut,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import SignOutConfirmModal from "@/components/SignOutConfirmModal";
import { ApiError, userApi } from "@/lib/api";
import type {
  AuthUser,
  CustomerProfile,
  Gender,
  LandlordProfile,
} from "@/types/auth";

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type AccountTab = "profile" | "password" | "deactivate";

export default function AccountModal({ isOpen, onClose }: AccountModalProps) {
  const { user } = useAuth();

  if (!isOpen || !user) return null;

  return (
    <AccountModalContent
      key={`${user.user_id}-${user.updated_at || "open"}`}
      user={user}
      onClose={onClose}
    />
  );
}

function AccountModalContent({
  user,
  onClose,
}: {
  user: AuthUser;
  onClose: () => void;
}) {
  const { setUser, logout } = useAuth();
  const profile = user.profile;
  const cust = user.role === "customer" ? (profile as CustomerProfile | null) : null;
  const ll = user.role === "landlord" ? (profile as LandlordProfile | null) : null;

  const [activeTab, setActiveTab] = useState<AccountTab>("profile");
  const [loading, setLoading] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Profile fields initialized directly from current user
  const [email, setEmail] = useState(user.email || "");
  const [fullName, setFullName] = useState(profile?.full_name || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [nic, setNic] = useState(profile?.nic || "");
  const [gender, setGender] = useState<"" | Gender>(
    (cust?.gender as Gender) || ""
  );
  const [dateOfBirth, setDateOfBirth] = useState(
    cust?.date_of_birth ? String(cust.date_of_birth).slice(0, 10) : ""
  );
  const [address, setAddress] = useState(cust?.address || "");
  const [description, setDescription] = useState(ll?.description || "");

  // Password fields
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  // Deactivate field
  const [deactivatePassword, setDeactivatePassword] = useState("");

  const switchTab = (tab: AccountTab) => {
    setActiveTab(tab);
    setError(null);
    setSuccessMsg(null);
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      const res = await userApi.updateMe({
        email: email.trim(),
        ...(user.role !== "admin"
          ? {
              full_name: fullName.trim(),
              phone: phone.trim(),
              nic: nic.trim(),
            }
          : {}),
        ...(user.role === "customer"
          ? {
              ...(gender ? { gender } : {}),
              ...(dateOfBirth ? { date_of_birth: dateOfBirth } : {}),
              address: address.trim(),
            }
          : {}),
        ...(user.role === "landlord"
          ? { description: description.trim() }
          : {}),
      });
      setUser(res.data.user);
      setSuccessMsg(res.message || "Profile updated successfully.");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to update profile."
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters long.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError("New passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await userApi.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setSuccessMsg(res.message || "Password updated successfully.");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to change password."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDeactivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      await userApi.deactivateMe({ password: deactivatePassword });
      setDeactivatePassword("");
      await logout();
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to deactivate account."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogoutClick = () => {
    setSignOutOpen(true);
  };

  const handleConfirmLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
      setSignOutOpen(false);
      onClose();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative border border-[#e5e8ef] my-6 max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-[#818181] hover:text-[#162b83] p-1.5 rounded-full hover:bg-gray-100 transition-colors"
          aria-label="Close account modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-5 pr-8">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-[#162b83] text-white flex items-center justify-center font-montserrat font-bold text-base">
              {(user.profile?.full_name || user.email).charAt(0).toUpperCase()}
            </div>
            <div>
              <h3 className="font-montserrat font-bold text-lg text-[#393a47] leading-tight">
                {user.profile?.full_name || user.email}
              </h3>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs font-lato text-[#626262]">
                  {user.email}
                </span>
                <span className="px-2 py-0.5 rounded bg-[#eef2ff] text-[#162b83] text-[10px] font-montserrat font-bold uppercase tracking-wider">
                  {user.role}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#e5e8ef] mb-5 gap-2">
          <button
            type="button"
            onClick={() => switchTab("profile")}
            className={`pb-2.5 px-2 font-montserrat font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 relative transition-colors ${
              activeTab === "profile"
                ? "text-[#162b83] after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-full after:h-0.5 after:bg-[#162b83]"
                : "text-[#818181] hover:text-[#393a47]"
            }`}
          >
            <UserIcon className="w-3.5 h-3.5" />
            Profile
          </button>
          <button
            type="button"
            onClick={() => switchTab("password")}
            className={`pb-2.5 px-2 font-montserrat font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 relative transition-colors ${
              activeTab === "password"
                ? "text-[#162b83] after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-full after:h-0.5 after:bg-[#162b83]"
                : "text-[#818181] hover:text-[#393a47]"
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            Password
          </button>
          <button
            type="button"
            onClick={() => switchTab("deactivate")}
            className={`pb-2.5 px-2 font-montserrat font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 relative transition-colors ${
              activeTab === "deactivate"
                ? "text-red-600 after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-full after:h-0.5 after:bg-red-600"
                : "text-[#818181] hover:text-red-600"
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            Deactivate
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-lato flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-lato flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        {activeTab === "profile" && (
          <form onSubmit={handleProfileSave} className="space-y-3.5">
            <div>
              <label className="block text-xs font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3.5 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
              />
            </div>

            {user.role !== "admin" && (
              <>
                <div>
                  <label className="block text-xs font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3.5 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                      Phone
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3.5 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                      NIC
                    </label>
                    <input
                      type="text"
                      required
                      value={nic}
                      onChange={(e) => setNic(e.target.value)}
                      className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3.5 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                    />
                  </div>
                </div>
              </>
            )}

            {user.role === "customer" && (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                      Gender
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as "" | Gender)}
                      className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                    >
                      <option value="">Prefer not to say</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                      className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                    Address
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3.5 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                  />
                </div>
              </>
            )}

            {user.role === "landlord" && (
              <div>
                <label className="block text-xs font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3.5 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
                />
              </div>
            )}

            <div className="pt-2 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleLogoutClick}
                className="px-4 py-2.5 rounded-lg border border-[#e5e8ef] text-xs font-montserrat font-bold text-[#626262] hover:text-red-600 hover:border-red-200 flex items-center gap-1.5 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
              <button
                type="submit"
                disabled={loading}
                className="btn-mountain-primary px-6 py-2.5 rounded-lg text-xs flex items-center gap-2 disabled:opacity-60"
              >
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save Changes
              </button>
            </div>
          </form>
        )}

        {activeTab === "password" && (
          <form onSubmit={handlePasswordChange} className="space-y-3.5">
            <div>
              <label className="block text-xs font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3.5 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
              />
            </div>
            <div>
              <label className="block text-xs font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3.5 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
              />
            </div>
            <div>
              <label className="block text-xs font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3.5 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-[#162b83]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-mountain-primary w-full py-2.5 rounded-lg text-xs flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Update Password
            </button>
          </form>
        )}

        {activeTab === "deactivate" && (
          <form onSubmit={handleDeactivate} className="space-y-4">
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs font-lato text-red-800 leading-relaxed">
              Deactivating your account will set your status to{" "}
              <strong>inactive</strong> and sign you out immediately. You will
              not be able to sign in again until an administrator reactivates
              your account.
            </div>
            <div>
              <label className="block text-xs font-montserrat font-bold uppercase tracking-wider text-[#393a47] mb-1">
                Confirm with Current Password
              </label>
              <input
                type="password"
                required
                value={deactivatePassword}
                onChange={(e) => setDeactivatePassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full bg-[#f8f9fc] border border-[#e5e8ef] rounded-lg px-3.5 py-2 text-xs font-lato focus:bg-white focus:outline-none focus:border-red-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg text-xs font-montserrat font-bold uppercase tracking-wider bg-red-600 hover:bg-red-700 text-white transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Deactivate My Account
            </button>
          </form>
        )}
      </div>

      <SignOutConfirmModal
        isOpen={signOutOpen}
        loading={signingOut}
        userEmail={user.email}
        onCancel={() => setSignOutOpen(false)}
        onConfirm={handleConfirmLogout}
      />
    </div>
  );
}
