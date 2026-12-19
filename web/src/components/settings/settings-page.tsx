"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { changePassword, deleteAccount, updateName } from "@/lib/auth";

type Preferences = {
  reviewComplete: boolean;
  securityAlerts: boolean;
  productUpdates: boolean;
};

const defaultPreferences: Preferences = {
  reviewComplete: true,
  securityAlerts: true,
  productUpdates: false,
};

const inputClass =
  "w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-primary";

const buttonClass =
  "rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";

export function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const router = useRouter();
  const [preferences, setPreferences] =
    useState<Preferences>(defaultPreferences);

  const [name, setName] = useState("");
  const [nameLoading, setNameLoading] = useState(false);
  const [nameMessage, setNameMessage] = useState("");
  const [nameError, setNameError] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmation, setDeleteConfirmation] = useState("");

  const [passwordLoading, setPasswordLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleteMessage, setDeleteMessage] = useState("");
  useEffect(() => {
    try {
      const saved = localStorage.getItem("codesage-settings-preferences");
      if (saved) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setPreferences({
          ...defaultPreferences,
          ...JSON.parse(saved),
        });
      }
    } catch {
      setPreferences(defaultPreferences);
    }
  }, []);

  function updatePreference(key: keyof Preferences, value: boolean) {
    const updated = { ...preferences, [key]: value };

    setPreferences(updated);
    localStorage.setItem(
      "codesage-settings-preferences",
      JSON.stringify(updated),
    );
  }

  async function handleNameChange(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNameMessage("");
    setNameError("");

    const trimmedName = name.trim();

    if (!trimmedName || trimmedName.length > 100) {
      setNameError("Name must contain between 1 and 100 characters.");
      return;
    }

    setNameLoading(true);

    try {
      await updateName(trimmedName);
      await refreshUser();
      setNameMessage("Name updated successfully.");
    } catch (error) {
      setNameError(
        error instanceof Error ? error.message : "Unable to update name.",
      );
    } finally {
      setNameLoading(false);
    }
  }
  async function handlePasswordChange(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordMessage("");
    setPasswordError("");

    if (newPassword.length < 12) {
      setPasswordError("New password must contain at least 12 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirmation do not match.");
      return;
    }

    setPasswordLoading(true);

    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMessage("Password updated successfully.");
    } catch (error) {
      setPasswordError(
        error instanceof Error ? error.message : "Unable to update password.",
      );
    } finally {
      setPasswordLoading(false);
    }
  }

  async function handleDeleteAccount(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDeleteError("");
    setDeleteMessage("");

    if (deleteConfirmation !== "DELETE") {
      setDeleteError('Type "DELETE" to confirm account deletion.');
      return;
    }

    setDeleteLoading(true);

    try {
      await deleteAccount({ password: deletePassword });
      localStorage.removeItem("codesage-settings-preferences");
      setDeleteMessage("Account deleted. Redirecting...");
      router.push("/login");
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : "Unable to delete account.",
      );
      setDeleteLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border bg-surface p-6">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-foreground">Account</h2>
          <p className="mt-1 text-sm text-muted">
            Your CodeSage AI account information.
          </p>
        </div>

        <form onSubmit={handleNameChange} className="space-y-4">
          <div>
            <label
              htmlFor="account-name"
              className="mb-2 block text-xs font-medium uppercase tracking-wider text-muted"
            >
              Full name
            </label>
            <input
              id="account-name"
              type="text"
              autoComplete="name"
              maxLength={100}
              required
              placeholder="Enter your full name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={inputClass}
            />
          </div>

          {nameError && (
            <p role="alert" className="text-sm text-red-400">
              {nameError}
            </p>
          )}
          {nameMessage && (
            <p role="status" className="text-sm text-emerald-400">
              {nameMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={
              nameLoading || !name.trim() || name.trim() === (user?.name ?? "")
            }
            className={buttonClass}
          >
            {nameLoading ? "Saving..." : "Save Name"}
          </button>
        </form>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted">
              Email address
            </p>
            <div className="rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground">
              {user?.email ?? "Loading..."}
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted">
              Account role
            </p>
            <div className="rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground">
              {user?.role ?? "USER"}
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-foreground">
            Notification Preferences
          </h2>
          <p className="mt-1 text-sm text-muted">
            These preferences are saved locally in this browser.
          </p>
        </div>

        <div className="space-y-4">
          {(
            [
              [
                "reviewComplete",
                "Review completion",
                "Review-related notification preference.",
              ],
              [
                "securityAlerts",
                "Security alerts",
                "Security-related notification preference.",
              ],
              [
                "productUpdates",
                "Product updates",
                "New features and product announcements.",
              ],
            ] as const
          ).map(([key, label, description]) => (
            <label
              key={key}
              className="flex cursor-pointer items-center justify-between gap-4"
            >
              <span>
                <span className="block text-sm font-medium text-foreground">
                  {label}
                </span>
                <span className="mt-1 block text-xs text-muted">
                  {description}
                </span>
              </span>
              <input
                type="checkbox"
                checked={preferences[key]}
                onChange={(event) =>
                  updatePreference(key, event.target.checked)
                }
                className="h-4 w-4 accent-primary"
              />
            </label>
          ))}
        </div>
        <p className="mt-5 text-xs text-muted">
          These settings do not currently control email or push delivery.
        </p>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-foreground">Security</h2>
          <p className="mt-1 text-sm text-muted">
            Change your account password.
          </p>
        </div>

        <form onSubmit={handlePasswordChange} className="space-y-4">
          <input
            type="password"
            required
            maxLength={128}
            autoComplete="current-password"
            placeholder="Current password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            className={inputClass}
          />
          <input
            type="password"
            required
            minLength={12}
            maxLength={128}
            autoComplete="new-password"
            placeholder="New password (minimum 12 characters)"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            className={inputClass}
          />
          <input
            type="password"
            required
            maxLength={128}
            autoComplete="new-password"
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            className={inputClass}
          />

          {passwordError && (
            <p role="alert" className="text-sm text-red-400">
              {passwordError}
            </p>
          )}
          {passwordMessage && (
            <p role="status" className="text-sm text-emerald-400">
              {passwordMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={passwordLoading}
            className={buttonClass}
          >
            {passwordLoading ? "Updating..." : "Update Password"}
          </button>
        </form>
        <p className="mt-4 text-xs text-muted">
          Changing your password revokes other active sessions.
        </p>
      </section>

      <section className="rounded-2xl border border-red-200 bg-red-50 p-6 dark:border-red-500/25 dark:bg-red-500/4">
        <h2 className="text-lg font-semibold text-red-700 dark:text-red-300">
          Danger Zone
        </h2>
        <p className="mt-2 text-sm text-muted">
          Permanently delete your account and associated projects, reviews, and
          account data. This action cannot be undone.
        </p>

        <form onSubmit={handleDeleteAccount} className="mt-5 space-y-4">
          <input
            type="password"
            required
            maxLength={128}
            autoComplete="current-password"
            placeholder="Confirm your account password"
            value={deletePassword}
            onChange={(event) => setDeletePassword(event.target.value)}
            className={inputClass}
          />
          <input
            type="text"
            required
            placeholder="Type DELETE to confirm"
            value={deleteConfirmation}
            onChange={(event) => setDeleteConfirmation(event.target.value)}
            className={inputClass}
          />

          {deleteError && (
            <p role="alert" className="text-sm text-red-400">
              {deleteError}
            </p>
          )}
          {deleteMessage && (
            <p role="status" className="text-sm text-emerald-400">
              {deleteMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={
              deleteLoading ||
              deleteConfirmation !== "DELETE" ||
              !deletePassword
            }
            className="rounded-xl border border-red-300 bg-red-100 px-5 py-2.5 text-sm font-semibold text-red-800 transition hover:border-red-400 hover:bg-red-200 disabled:cursor-not-allowed disabled:opacity-70 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-500/20"
          >
            {deleteLoading ? "Deleting account..." : "Delete Account"}
          </button>
        </form>
      </section>
    </div>
  );
}
