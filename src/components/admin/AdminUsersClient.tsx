"use client";

import { useEffect, useState } from "react";
import { Plus, Shield, Trash2, UserCheck, UserX } from "lucide-react";
import {
  ADMIN_MODULES,
  normalizeAdminPermissions,
  ROLE_DEFAULT_PERMISSIONS,
  ROLE_LABELS,
} from "@/lib/rbac";
import type { AdminPermission, AdminRole, StoreUserAccount } from "@/types/store";

export function AdminUsersClient({
  initialUsers,
  currentUserId,
  locked,
}: {
  initialUsers: StoreUserAccount[];
  currentUserId: string;
  locked: boolean;
}) {
  const [users, setUsers] = useState<StoreUserAccount[]>(initialUsers);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<AdminRole>("staff");
  const [selectedPermissions, setSelectedPermissions] = useState<AdminPermission[]>(
    ROLE_DEFAULT_PERMISSIONS.staff
  );
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    if (!message || message.type !== "ok") return;
    const timer = setTimeout(() => setMessage(null), 3000);
    return () => clearTimeout(timer);
  }, [message]);

  function handleRoleChange(nextRole: AdminRole) {
    setRole(nextRole);
    setSelectedPermissions([...ROLE_DEFAULT_PERMISSIONS[nextRole]]);
  }

  function toggleNewPermission(perm: AdminPermission) {
    if (role === "owner") return;
    setSelectedPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    if (locked) return;
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          email,
          password,
          role,
          permissions: normalizeAdminPermissions(role, selectedPermissions),
        }),
      });
      const json = (await res.json()) as { user?: StoreUserAccount; error?: string };
      if (!res.ok || !json.user) {
        setMessage({ type: "err", text: json.error || "Failed to add team user." });
        return;
      }
      setUsers((prev) => [...prev, json.user!]);
      setFullName("");
      setEmail("");
      setPassword("");
      setRole("staff");
      setSelectedPermissions([...ROLE_DEFAULT_PERMISSIONS.staff]);
      setMessage({ type: "ok", text: `User ${json.user.email} added with assigned rights.` });
    } catch {
      setMessage({ type: "err", text: "Network error creating user." });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleUserPermission(user: StoreUserAccount, perm: AdminPermission) {
    if (locked || user.role === "owner") return;
    const nextPerms = user.permissions.includes(perm)
      ? user.permissions.filter((p) => p !== perm)
      : [...user.permissions, perm];
    if (nextPerms.length === 0) {
      setMessage({ type: "err", text: "Each user must keep at least one right." });
      return;
    }

    setBusyId(user.id);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: user.id, permissions: nextPerms }),
      });
      const json = (await res.json()) as { user?: StoreUserAccount; error?: string };
      if (!res.ok || !json.user) {
        setMessage({ type: "err", text: json.error || "Failed to update rights." });
        return;
      }
      setUsers((prev) => prev.map((u) => (u.id === user.id ? json.user! : u)));
    } finally {
      setBusyId(null);
    }
  }

  async function handleChangeUserRole(user: StoreUserAccount, nextRole: AdminRole) {
    if (locked || user.id === currentUserId || user.role === nextRole) return;
    setBusyId(user.id);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: user.id,
          role: nextRole,
          permissions: ROLE_DEFAULT_PERMISSIONS[nextRole],
        }),
      });
      const json = (await res.json()) as { user?: StoreUserAccount; error?: string };
      if (!res.ok || !json.user) {
        setMessage({ type: "err", text: json.error || "Failed to change role." });
        return;
      }
      setUsers((prev) => prev.map((u) => (u.id === user.id ? json.user! : u)));
      setMessage({
        type: "ok",
        text: `Updated ${user.email} role to ${ROLE_LABELS[nextRole]}.`,
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleActive(user: StoreUserAccount) {
    if (locked || user.id === currentUserId) return;
    setBusyId(user.id);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: user.id, is_active: !user.is_active }),
      });
      const json = (await res.json()) as { user?: StoreUserAccount; error?: string };
      if (!res.ok || !json.user) {
        setMessage({ type: "err", text: json.error || "Failed to update user status." });
        return;
      }
      setUsers((prev) => prev.map((u) => (u.id === user.id ? json.user! : u)));
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteUser(user: StoreUserAccount) {
    if (locked || user.id === currentUserId) return;
    setBusyId(user.id);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/users?id=${encodeURIComponent(user.id)}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setMessage({ type: "err", text: json.error || "Failed to delete user." });
        return;
      }
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      setMessage({ type: "ok", text: `Removed user ${user.email}.` });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {message && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
            message.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Create Team User & Assign Rights */}
      <form
        onSubmit={handleCreateUser}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Add Admin / Staff User</h2>
            <p className="text-xs text-slate-500">
              Create team accounts and choose which admin modules they can access.
            </p>
          </div>
          <Shield className="h-4 w-4 text-slate-400" />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            inputMode="text"
            required
            disabled={locked}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Full name"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-900"
          />
          <input
            type="email"
            inputMode="email"
            required
            disabled={locked}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="user@estore.com"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-900"
          />
          <input
            type="password"
            inputMode="text"
            required
            minLength={6}
            disabled={locked}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 6 chars)"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-900"
          />
          <select
            value={role}
            disabled={locked}
            onChange={(e) => handleRoleChange(e.target.value as AdminRole)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-slate-900"
          >
            <option value="staff">User / Staff</option>
            <option value="manager">Manager</option>
            <option value="owner">Admin (Full Rights)</option>
          </select>
        </div>

        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Assigned Module Rights
          </p>
          <div className="flex flex-wrap gap-2">
            {ADMIN_MODULES.map((mod) => {
              const checked =
                role === "owner" || selectedPermissions.includes(mod.permission);
              return (
                <button
                  key={mod.permission}
                  type="button"
                  disabled={locked || role === "owner"}
                  onClick={() => toggleNewPermission(mod.permission)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                    checked
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {mod.label}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={locked || saving}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" />
          {saving ? "Creating..." : "Create User"}
        </button>
      </form>

      {/* Existing Team Accounts */}
      <div className="space-y-3">
        {users.map((user) => {
          const isSelf = user.id === currentUserId;
          const isBusy = busyId === user.id;
          return (
            <div
              key={user.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{user.full_name}</span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-700">
                      {ROLE_LABELS[user.role]}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        user.is_active
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {user.is_active ? "Active" : "Disabled"}
                    </span>
                    {isSelf && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                        You
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">{user.email}</p>
                </div>

                {!isSelf && (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Role for ${user.full_name}`}
                      value={user.role}
                      disabled={locked || isBusy}
                      onChange={(e) => handleChangeUserRole(user, e.target.value as AdminRole)}
                      className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-slate-900 disabled:opacity-50"
                    >
                      <option value="staff">User / Staff</option>
                      <option value="manager">Manager</option>
                      <option value="owner">Admin (Full Rights)</option>
                    </select>
                    <button
                      type="button"
                      disabled={locked || isBusy}
                      onClick={() => handleToggleActive(user)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      {user.is_active ? (
                        <>
                          <UserX className="h-3.5 w-3.5" /> Disable
                        </>
                      ) : (
                        <>
                          <UserCheck className="h-3.5 w-3.5" /> Enable
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={locked || isBusy}
                      onClick={() => handleDeleteUser(user)}
                      className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-3 border-t border-slate-100 pt-3">
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {user.role === "owner"
                    ? "Admin holds full rights across all sections"
                    : "Click a module pill to grant or revoke this user's right"}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {ADMIN_MODULES.map((mod) => {
                    const granted =
                      user.role === "owner" || user.permissions.includes(mod.permission);
                    return (
                      <button
                        key={mod.permission}
                        type="button"
                        disabled={locked || isBusy || user.role === "owner"}
                        onClick={() => handleToggleUserPermission(user, mod.permission)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                          granted
                            ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                            : "border-slate-200 bg-slate-50 text-slate-400 hover:text-slate-700"
                        } disabled:cursor-default`}
                      >
                        {granted ? "✓ " : "+ "}
                        {mod.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
