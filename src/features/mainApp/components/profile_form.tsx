import { useContext, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  FiArrowLeft, FiBell, FiKey, FiMail, FiPhone,
  FiSave, FiShield, FiUser, FiCheckCircle, FiAlertCircle,
} from "react-icons/fi";
import { api, markApiErrorHandled } from "../../../config/api";
import { AuthContextProvider } from "../../../stores/authContext";
import { formatApiError } from "../shared/utils/formatApiError";
import "./profile_form.css";

/* ─── Types ──────────────────────────────────────────── */
interface CurrentUserProfile {
  id: number | null;
  username: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  roleCode: string;
  roleName: string;
  isActive: boolean;
  isLocked: boolean;
}

interface UserSettings {
  emailNotifications: boolean;
  smsNotifications: boolean;
  marketingNotifications: boolean;
  twoFactorEnabled: boolean;
  loginAlerts: boolean;
  allowMultipleSessions: boolean;
}

interface PasswordFormState {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

/* ─── Defaults ───────────────────────────────────────── */
const EMPTY_PROFILE: CurrentUserProfile = {
  id: null, username: "", fullName: "", email: "",
  phoneNumber: "", roleCode: "", roleName: "", isActive: false, isLocked: false,
};

const EMPTY_SETTINGS: UserSettings = {
  emailNotifications: false, smsNotifications: false,
  marketingNotifications: false, twoFactorEnabled: false,
  loginAlerts: false, allowMultipleSessions: false,
};

const EMPTY_PASSWORD_FORM: PasswordFormState = {
  currentPassword: "", newPassword: "", confirmPassword: "",
};

/* ═══════════════════════════════════════════════════════
   COMPONENT
═══════════════════════════════════════════════════════ */
export default function ProfileForm() {
  const navigate    = useNavigate();
  const location    = useLocation();
  const authContext = useContext(AuthContextProvider);
  const isSettingsRoute = location.pathname.endsWith("/settings");
  const authToken = authContext?.token ?? null;

  const [loading, setLoading]                 = useState(true);
  const [profileSaving, setProfileSaving]     = useState(false);
  const [passwordSaving, setPasswordSaving]   = useState(false);
  const [settingsSaving, setSettingsSaving]   = useState(false);
  const [profile, setProfile]                 = useState<CurrentUserProfile>(EMPTY_PROFILE);
  const [settings, setSettings]               = useState<UserSettings>(EMPTY_SETTINGS);
  const [passwordForm, setPasswordForm]       = useState<PasswordFormState>(EMPTY_PASSWORD_FORM);
  const [successMessage, setSuccessMessage]   = useState("");
  const [errorMessage, setErrorMessage]       = useState("");

  /* ── Load ──────────────────────────────────────────── */
  useEffect(() => {
    let isMounted = true;
    async function loadPage() {
      setLoading(true); setErrorMessage("");
      try {
        const requests: Promise<any>[] = [api.get("/foundation/users/me")];
        if (isSettingsRoute) requests.push(api.get("/foundation/users/me/settings"));
        const [profileResponse, settingsResponse] = await Promise.all(requests);
        if (!isMounted) return;
        const nextProfile = normalizeProfile(profileResponse.data);
        setProfile(nextProfile);
        syncAuthUser(authContext?.setUser, authToken, nextProfile);
        if (settingsResponse) setSettings(normalizeSettings(settingsResponse.data));
      } catch (error) {
        markApiErrorHandled(error);
        const parsed = formatApiError(error, `Unable to load ${isSettingsRoute ? "settings" : "profile"}.`);
        if (isMounted) setErrorMessage(parsed.message);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    void loadPage();
    return () => { isMounted = false; };
  }, [authToken, isSettingsRoute]);

  /* ── Computed ──────────────────────────────────────── */
  const statusLabel = useMemo(() => {
    if (profile.isLocked) return "Locked";
    return profile.isActive ? "Active" : "Inactive";
  }, [profile.isActive, profile.isLocked]);

  const statusClass = profile.isLocked ? "locked" : profile.isActive ? "active" : "inactive";
  const profileInitials = (profile.fullName || profile.username || "U").trim().slice(0, 2).toUpperCase();
  const pageTitle = isSettingsRoute ? "Settings" : "My Profile";
  const pageDescription = isSettingsRoute
    ? `Preferences and security for ${profile.fullName || profile.username || "Current User"}.`
    : "Manage your identity details, contact info, and display preferences.";

  /* ── Handlers ──────────────────────────────────────── */
  const handleProfileChange  = (field: keyof CurrentUserProfile, value: string) =>
    setProfile(p => ({ ...p, [field]: value }));

  const handlePasswordChange = (field: keyof PasswordFormState, value: string) =>
    setPasswordForm(p => ({ ...p, [field]: value }));

  const handleSettingsToggle = (field: keyof UserSettings, checked: boolean) =>
    setSettings(p => ({ ...p, [field]: checked }));

  const clearMessages = () => { setSuccessMessage(""); setErrorMessage(""); };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setProfileSaving(true); clearMessages();
    try {
      const { data } = await api.put("/foundation/users/me", {
        fullName: profile.fullName,
        email: profile.email,
        phoneNumber: profile.phoneNumber || null,
      });
      const updated = normalizeProfile(data);
      setProfile(updated);
      syncAuthUser(authContext?.setUser, authToken, updated);
      setSuccessMessage("Profile updated successfully.");
    } catch (error) {
      markApiErrorHandled(error);
      setErrorMessage(formatApiError(error, "Unable to update profile.").message);
    } finally { setProfileSaving(false); }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setPasswordSaving(true); clearMessages();
    try {
      const { data } = await api.post("/foundation/users/me/password", passwordForm);
      setPasswordForm(EMPTY_PASSWORD_FORM);
      setSuccessMessage(typeof data?.message === "string" ? data.message : "Password changed successfully.");
    } catch (error) {
      markApiErrorHandled(error);
      setErrorMessage(formatApiError(error, "Unable to update password.").message);
    } finally { setPasswordSaving(false); }
  };

  const handleSettingsSubmit = async () => {
    setSettingsSaving(true); clearMessages();
    try {
      const { data } = await api.put("/foundation/users/me/settings", settings);
      setSettings(normalizeSettings(data));
      setSuccessMessage("Settings updated successfully.");
    } catch (error) {
      markApiErrorHandled(error);
      setErrorMessage(formatApiError(error, "Unable to update settings.").message);
    } finally { setSettingsSaving(false); }
  };

  /* ── Render ─────────────────────────────────────────── */
  return (
    <section className="account-page-shell">

      {/* ── Hero ── */}
      <div className="account-page-hero">
        <div className="account-page-hero-copy">
          <span className="account-page-kicker">Account</span>
          <h1>{pageTitle}</h1>
          <p>{pageDescription}</p>
          <div className="account-page-hero-meta">
            <div className="account-page-hero-chip">
              <span className="account-page-hero-chip-label">Role</span>
              <strong>{profile.roleName || "User"}</strong>
            </div>
            <div className="account-page-hero-chip">
              <span className="account-page-hero-chip-label">Status</span>
              <strong>{statusLabel}</strong>
            </div>
            <div className="account-page-hero-chip">
              <span className="account-page-hero-chip-label">Contact</span>
              <strong>{profile.email || "Not set"}</strong>
            </div>
          </div>
        </div>
        <button type="button" className="account-page-back-btn" onClick={() => navigate("/main-app/dashboard")}>
          <FiArrowLeft />
          <span>Back to Dashboard</span>
        </button>
      </div>

      {/* ── Alerts ── */}
      {successMessage && (
        <div className="account-page-alert success">
          <FiCheckCircle style={{ width: 18, height: 18, flexShrink: 0 }} />
          {successMessage}
        </div>
      )}
      {errorMessage && (
        <div className="account-page-alert error">
          <FiAlertCircle style={{ width: 18, height: 18, flexShrink: 0 }} />
          {errorMessage}
        </div>
      )}

      {/* ── Loading ── */}
      {loading ? (
        <div className="account-page-grid profile" style={{ marginTop: 0 }}>
          <article className="account-page-card">
            <div className="account-page-loading">Loading account details…</div>
          </article>
        </div>

      /* ═══════ SETTINGS ROUTE ═══════ */
      ) : isSettingsRoute ? (
        <div className="account-page-grid settings">

          {/* Change Password */}
          <article className="account-page-card account-page-card-accent">
            <div className="account-page-card-header">
              <span className="account-page-icon"><FiKey /></span>
              <div>
                <h2>Change Password</h2>
                <p>Use a strong password with at least 8 characters.</p>
              </div>
            </div>
            <form className="account-page-form" onSubmit={handlePasswordSubmit}>
              <label>
                <span>Current Password</span>
                <input
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={e => handlePasswordChange("currentPassword", e.target.value)}
                  placeholder="Enter current password"
                  required
                />
              </label>
              <label>
                <span>New Password</span>
                <input
                  type="password"
                  value={passwordForm.newPassword}
                  onChange={e => handlePasswordChange("newPassword", e.target.value)}
                  placeholder="At least 8 characters"
                  minLength={8}
                  required
                />
              </label>
              <label>
                <span>Confirm New Password</span>
                <input
                  type="password"
                  value={passwordForm.confirmPassword}
                  onChange={e => handlePasswordChange("confirmPassword", e.target.value)}
                  placeholder="Repeat new password"
                  minLength={8}
                  required
                />
              </label>
              <button type="submit" className="account-page-primary-btn" disabled={passwordSaving} style={{ marginTop: 4 }}>
                <FiSave />
                <span>{passwordSaving ? "Updating…" : "Update Password"}</span>
              </button>
            </form>
          </article>

          {/* Notification Preferences */}
          <article className="account-page-card">
            <div className="account-page-card-header">
              <span className="account-page-icon"><FiBell /></span>
              <div>
                <h2>Notification Preferences</h2>
                <p>Control how and where you receive alerts.</p>
              </div>
            </div>
            <div className="account-page-checkbox-list">
              {(
                [
                  { key: "emailNotifications",    label: "Email Notifications"  },
                  { key: "smsNotifications",      label: "SMS Notifications"    },
                  { key: "marketingNotifications",label: "Marketing Updates"    },
                ] as const
              ).map(({ key, label }) => (
                <label key={key} className="account-page-checkbox-row">
                  <input
                    type="checkbox"
                    checked={settings[key]}
                    onChange={e => handleSettingsToggle(key, e.target.checked)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            <div className="account-page-inline-note">
              Notification preferences control delivery across operational alerts, confirmations, and routine account updates.
            </div>
          </article>

          {/* Security Options — full width */}
          <article className="account-page-card account-page-span-full">
            <div className="account-page-card-header">
              <span className="account-page-icon"><FiShield /></span>
              <div>
                <h2>Security Options</h2>
                <p>Manage authentication methods and session policies.</p>
              </div>
            </div>
            <div className="account-page-checkbox-grid">
              {(
                [
                  { key: "twoFactorEnabled",     label: "Enable Two-Factor Authentication" },
                  { key: "loginAlerts",          label: "Login Alerts"                     },
                  { key: "allowMultipleSessions",label: "Allow Multiple Sessions"           },
                ] as const
              ).map(({ key, label }) => (
                <label key={key} className="account-page-checkbox-row">
                  <input
                    type="checkbox"
                    checked={settings[key]}
                    onChange={e => handleSettingsToggle(key, e.target.checked)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            <button
              type="button"
              className="account-page-primary-btn"
              onClick={() => void handleSettingsSubmit()}
              disabled={settingsSaving}
            >
              <FiSave />
              <span>{settingsSaving ? "Saving…" : "Save Settings"}</span>
            </button>
          </article>
        </div>

      /* ═══════ PROFILE ROUTE ═══════ */
      ) : (
        <div className="account-page-grid profile">

          {/* Profile summary card */}
          <article className="account-page-card account-page-card-accent account-page-span-full">
            <div className="account-page-profile-summary">
              <div className="account-page-profile-avatar">
                {profileInitials}
              </div>
              <div>
                <h2>{profile.fullName || profile.username || "Current User"}</h2>
                <p>{profile.roleName || "User"}</p>
              </div>
              <div className={`account-page-status-pill ${statusClass}`}>
                {statusLabel}
              </div>
            </div>

            {/* Quick-view meta row */}
            <div className="account-page-profile-meta-grid">
              <div className="account-page-profile-meta">
                <span>Username</span>
                <strong>{profile.username || "Not set"}</strong>
              </div>
              <div className="account-page-profile-meta">
                <span>Email</span>
                <strong>{profile.email || "Not set"}</strong>
              </div>
              <div className="account-page-profile-meta">
                <span>Phone</span>
                <strong>{profile.phoneNumber || "Not set"}</strong>
              </div>
              <div className="account-page-profile-meta">
                <span>Role Code</span>
                <strong>{profile.roleCode || "—"}</strong>
              </div>
            </div>
          </article>

          {/* Edit Profile card */}
          <article className="account-page-card account-page-span-full">
            <div className="account-page-card-header">
              <span className="account-page-icon"><FiUser /></span>
              <div>
                <h2>Edit Profile</h2>
                <p>Update your name, email, and contact information.</p>
              </div>
            </div>

            {/* Section — Identity */}
            <div className="account-page-section-title">
              <span className="account-page-section-title-text">Identity</span>
              <div className="account-page-section-line" />
            </div>

            <form className="account-page-form-grid" onSubmit={handleProfileSubmit}>
              <label>
                <span>Full Name</span>
                <input
                  type="text"
                  value={profile.fullName}
                  onChange={e => handleProfileChange("fullName", e.target.value)}
                  placeholder="Your display name"
                  required
                />
              </label>

              <label>
                <span>Username</span>
                <input
                  type="text"
                  value={profile.username}
                  readOnly
                  className="readonly"
                  title="Username cannot be changed"
                />
              </label>

              <label>
                <span>Email Address</span>
                <div className="account-page-input-with-icon">
                  <FiMail />
                  <input
                    type="email"
                    value={profile.email}
                    onChange={e => handleProfileChange("email", e.target.value)}
                    placeholder="your@email.com"
                    required
                  />
                </div>
              </label>

              <label>
                <span>Phone Number</span>
                <div className="account-page-input-with-icon">
                  <FiPhone />
                  <input
                    type="text"
                    value={profile.phoneNumber}
                    onChange={e => handleProfileChange("phoneNumber", e.target.value)}
                    placeholder="+255 000 000 000"
                  />
                </div>
              </label>

              <label>
                <span>Role</span>
                <input
                  type="text"
                  value={profile.roleName}
                  readOnly
                  className="readonly"
                  title="Role is assigned by an administrator"
                />
              </label>

              <label>
                <span>Account Status</span>
                <input
                  type="text"
                  value={statusLabel}
                  readOnly
                  className="readonly"
                  title="Status is managed by an administrator"
                />
              </label>

              <div className="account-page-actions">
                <button type="submit" className="account-page-primary-btn" disabled={profileSaving}>
                  <FiSave />
                  <span>{profileSaving ? "Saving…" : "Save Changes"}</span>
                </button>
              </div>
            </form>
          </article>
        </div>
      )}
    </section>
  );
}

/* ═══════════════════════════════════════════════════════
   HELPERS
═══════════════════════════════════════════════════════ */
function normalizeProfile(value: unknown): CurrentUserProfile {
  const raw = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  return {
    id: typeof raw.id === "number" ? raw.id : raw.id != null ? Number(raw.id) : null,
    username:    typeof raw.username    === "string" ? raw.username    : "",
    fullName:    typeof raw.fullName    === "string" ? raw.fullName    : "",
    email:       typeof raw.email       === "string" ? raw.email       : "",
    phoneNumber: typeof raw.phoneNumber === "string" ? raw.phoneNumber : "",
    roleCode:    typeof raw.roleCode    === "string" ? raw.roleCode    : "",
    roleName:    typeof raw.roleName    === "string" ? raw.roleName    : "",
    isActive:    Boolean(raw.isActive),
    isLocked:    Boolean(raw.isLocked),
  };
}

function normalizeSettings(value: unknown): UserSettings {
  const raw = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  return {
    emailNotifications:    Boolean(raw.emailNotifications),
    smsNotifications:      Boolean(raw.smsNotifications),
    marketingNotifications:Boolean(raw.marketingNotifications),
    twoFactorEnabled:      Boolean(raw.twoFactorEnabled),
    loginAlerts:           Boolean(raw.loginAlerts),
    allowMultipleSessions: Boolean(raw.allowMultipleSessions),
  };
}

function syncAuthUser(
  setUser: ((u: {
    id: string | null; username: string | null; fullName: string | null;
    roleCode: string | null; roleName: string | null; token: string | null;
    email: string | null; phoneNumber?: string | null;
    isActive?: boolean | null; isLocked?: boolean | null;
  } | null) => void) | undefined,
  token: string | null,
  profile: CurrentUserProfile,
) {
  if (!setUser) return;
  setUser({
    id: profile.id != null ? String(profile.id) : null,
    username:    profile.username    || null,
    fullName:    profile.fullName    || null,
    roleCode:    profile.roleCode    || null,
    roleName:    profile.roleName    || null,
    token,
    email:       profile.email       || null,
    phoneNumber: profile.phoneNumber || null,
    isActive:    profile.isActive,
    isLocked:    profile.isLocked,
  });
}