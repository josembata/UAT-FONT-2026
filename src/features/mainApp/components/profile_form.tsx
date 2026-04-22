import { useContext, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FiArrowLeft, FiBell, FiKey, FiMail, FiPhone, FiSave, FiShield, FiUser } from "react-icons/fi";
import { api, markApiErrorHandled } from "../../../config/api";
import { AuthContextProvider } from "../../../stores/authContext";
import { formatApiError } from "../shared/utils/formatApiError";
import "./profile_form.css";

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

const EMPTY_PROFILE: CurrentUserProfile = {
    id: null,
    username: "",
    fullName: "",
    email: "",
    phoneNumber: "",
    roleCode: "",
    roleName: "",
    isActive: false,
    isLocked: false,
};

const EMPTY_SETTINGS: UserSettings = {
    emailNotifications: false,
    smsNotifications: false,
    marketingNotifications: false,
    twoFactorEnabled: false,
    loginAlerts: false,
    allowMultipleSessions: false,
};

const EMPTY_PASSWORD_FORM: PasswordFormState = {
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
};

export default function ProfileForm() {
    const navigate = useNavigate();
    const location = useLocation();
    const authContext = useContext(AuthContextProvider);
    const isSettingsRoute = location.pathname.endsWith("/settings");
    const authToken = authContext?.token ?? null;

    const [loading, setLoading] = useState(true);
    const [profileSaving, setProfileSaving] = useState(false);
    const [passwordSaving, setPasswordSaving] = useState(false);
    const [settingsSaving, setSettingsSaving] = useState(false);
    const [profile, setProfile] = useState<CurrentUserProfile>(EMPTY_PROFILE);
    const [settings, setSettings] = useState<UserSettings>(EMPTY_SETTINGS);
    const [passwordForm, setPasswordForm] = useState<PasswordFormState>(EMPTY_PASSWORD_FORM);
    const [successMessage, setSuccessMessage] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    useEffect(() => {
        let isMounted = true;

        async function loadPage() {
            setLoading(true);
            setErrorMessage("");

            try {
                const requests = [api.get("/foundation/users/me")];
                if (isSettingsRoute) {
                    requests.push(api.get("/foundation/users/me/settings"));
                }

                const [profileResponse, settingsResponse] = await Promise.all(requests);
                if (!isMounted) {
                    return;
                }

                const nextProfile = normalizeProfile(profileResponse.data);
                setProfile(nextProfile);
                syncAuthUser(authContext?.setUser, authToken, nextProfile);

                if (settingsResponse) {
                    setSettings(normalizeSettings(settingsResponse.data));
                }
            } catch (error) {
                markApiErrorHandled(error);
                const parsed = formatApiError(error, `Unable to load ${isSettingsRoute ? "settings" : "profile"}.`);
                if (isMounted) {
                    setErrorMessage(parsed.message);
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        }

        void loadPage();
        return () => {
            isMounted = false;
        };
    }, [authToken, isSettingsRoute]);

    const pageTitle = isSettingsRoute ? "Settings" : "My Profile";
    const pageDescription = isSettingsRoute
        ? `Settings for ${profile.fullName || profile.username || "Current User"}.`
        : "Update the same identity details exposed by the backend profile page.";

    const statusLabel = useMemo(() => {
        if (profile.isLocked) return "Locked";
        return profile.isActive ? "Active" : "Inactive";
    }, [profile.isActive, profile.isLocked]);

    const handleProfileChange = (field: keyof CurrentUserProfile, value: string) => {
        setProfile((current) => ({ ...current, [field]: value }));
    };

    const handlePasswordChange = (field: keyof PasswordFormState, value: string) => {
        setPasswordForm((current) => ({ ...current, [field]: value }));
    };

    const handleSettingsToggle = (field: keyof UserSettings, checked: boolean) => {
        setSettings((current) => ({ ...current, [field]: checked }));
    };

    const handleProfileSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setProfileSaving(true);
        setSuccessMessage("");
        setErrorMessage("");

        try {
            const { data } = await api.put("/foundation/users/me", {
                fullName: profile.fullName,
                email: profile.email,
                phoneNumber: profile.phoneNumber || null,
            });
            const updatedProfile = normalizeProfile(data);
            setProfile(updatedProfile);
            syncAuthUser(authContext?.setUser, authToken, updatedProfile);
            setSuccessMessage("Profile updated successfully.");
        } catch (error) {
            markApiErrorHandled(error);
            const parsed = formatApiError(error, "Unable to update profile.");
            setErrorMessage(parsed.message);
        } finally {
            setProfileSaving(false);
        }
    };

    const handlePasswordSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setPasswordSaving(true);
        setSuccessMessage("");
        setErrorMessage("");

        try {
            const { data } = await api.post("/foundation/users/me/password", passwordForm);
            setPasswordForm(EMPTY_PASSWORD_FORM);
            setSuccessMessage(typeof data?.message === "string" ? data.message : "Password changed successfully.");
        } catch (error) {
            markApiErrorHandled(error);
            const parsed = formatApiError(error, "Unable to update password.");
            setErrorMessage(parsed.message);
        } finally {
            setPasswordSaving(false);
        }
    };

    const handleSettingsSubmit = async () => {
        setSettingsSaving(true);
        setSuccessMessage("");
        setErrorMessage("");

        try {
            const { data } = await api.put("/foundation/users/me/settings", settings);
            setSettings(normalizeSettings(data));
            setSuccessMessage("Settings updated successfully.");
        } catch (error) {
            markApiErrorHandled(error);
            const parsed = formatApiError(error, "Unable to update settings.");
            setErrorMessage(parsed.message);
        } finally {
            setSettingsSaving(false);
        }
    };

    return (
        <section className="account-page-shell">
            <div className="account-page-hero">
                <div>
                    <span className="account-page-kicker">Account</span>
                    <h1>{pageTitle}</h1>
                    <p>{pageDescription}</p>
                </div>
                <button
                    type="button"
                    className="account-page-back-btn"
                    onClick={() => navigate("/main-app/dashboard")}
                >
                    <FiArrowLeft />
                    <span>Back to Dashboard</span>
                </button>
            </div>

            {successMessage ? <div className="account-page-alert success">{successMessage}</div> : null}
            {errorMessage ? <div className="account-page-alert error">{errorMessage}</div> : null}

            {loading ? (
                <div className="account-page-card">
                    <div className="account-page-loading">Loading account details...</div>
                </div>
            ) : isSettingsRoute ? (
                <div className="account-page-grid settings">
                    <article className="account-page-card account-page-card-accent">
                        <div className="account-page-card-header">
                            <span className="account-page-icon"><FiKey /></span>
                            <div>
                                <h2>Change Password</h2>
                                <p>Use the same rules enforced by the backend settings page.</p>
                            </div>
                        </div>
                        <form className="account-page-form" onSubmit={handlePasswordSubmit}>
                            <label>
                                <span>Current Password</span>
                                <input
                                    type="password"
                                    value={passwordForm.currentPassword}
                                    onChange={(event) => handlePasswordChange("currentPassword", event.target.value)}
                                    required
                                />
                            </label>
                            <label>
                                <span>New Password</span>
                                <input
                                    type="password"
                                    value={passwordForm.newPassword}
                                    onChange={(event) => handlePasswordChange("newPassword", event.target.value)}
                                    minLength={8}
                                    required
                                />
                            </label>
                            <label>
                                <span>Confirm New Password</span>
                                <input
                                    type="password"
                                    value={passwordForm.confirmPassword}
                                    onChange={(event) => handlePasswordChange("confirmPassword", event.target.value)}
                                    minLength={8}
                                    required
                                />
                            </label>
                            <button type="submit" className="account-page-primary-btn" disabled={passwordSaving}>
                                <FiSave />
                                <span>{passwordSaving ? "Updating..." : "Update Password"}</span>
                            </button>
                        </form>
                    </article>

                    <article className="account-page-card">
                        <div className="account-page-card-header">
                            <span className="account-page-icon"><FiBell /></span>
                            <div>
                                <h2>Notification Preferences</h2>
                                <p>Mirror the notification toggles from the backend settings page.</p>
                            </div>
                        </div>
                        <div className="account-page-checkbox-list">
                            <label className="account-page-checkbox-row">
                                <input
                                    type="checkbox"
                                    checked={settings.emailNotifications}
                                    onChange={(event) => handleSettingsToggle("emailNotifications", event.target.checked)}
                                />
                                <span>Email Notifications</span>
                            </label>
                            <label className="account-page-checkbox-row">
                                <input
                                    type="checkbox"
                                    checked={settings.smsNotifications}
                                    onChange={(event) => handleSettingsToggle("smsNotifications", event.target.checked)}
                                />
                                <span>SMS Notifications</span>
                            </label>
                            <label className="account-page-checkbox-row">
                                <input
                                    type="checkbox"
                                    checked={settings.marketingNotifications}
                                    onChange={(event) => handleSettingsToggle("marketingNotifications", event.target.checked)}
                                />
                                <span>Marketing Updates</span>
                            </label>
                        </div>
                    </article>

                    <article className="account-page-card account-page-span-full">
                        <div className="account-page-card-header">
                            <span className="account-page-icon"><FiShield /></span>
                            <div>
                                <h2>Security Options</h2>
                                <p>Update security preferences and session policy.</p>
                            </div>
                        </div>
                        <div className="account-page-checkbox-grid">
                            <label className="account-page-checkbox-row">
                                <input
                                    type="checkbox"
                                    checked={settings.twoFactorEnabled}
                                    onChange={(event) => handleSettingsToggle("twoFactorEnabled", event.target.checked)}
                                />
                                <span>Enable Two-Factor Authentication</span>
                            </label>
                            <label className="account-page-checkbox-row">
                                <input
                                    type="checkbox"
                                    checked={settings.loginAlerts}
                                    onChange={(event) => handleSettingsToggle("loginAlerts", event.target.checked)}
                                />
                                <span>Login Alerts</span>
                            </label>
                            <label className="account-page-checkbox-row">
                                <input
                                    type="checkbox"
                                    checked={settings.allowMultipleSessions}
                                    onChange={(event) => handleSettingsToggle("allowMultipleSessions", event.target.checked)}
                                />
                                <span>Allow Multiple Sessions</span>
                            </label>
                        </div>
                        <button type="button" className="account-page-primary-btn" onClick={() => void handleSettingsSubmit()} disabled={settingsSaving}>
                            <FiSave />
                            <span>{settingsSaving ? "Saving..." : "Save Settings"}</span>
                        </button>
                    </article>
                </div>
            ) : (
                <div className="account-page-grid profile">
                    <article className="account-page-card account-page-card-accent account-page-span-full">
                        <div className="account-page-profile-summary">
                            <div className="account-page-profile-avatar">
                                {(profile.fullName || profile.username || "U").trim().slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                                <h2>{profile.fullName || profile.username || "Current User"}</h2>
                                <p>{profile.roleName || "User"}</p>
                            </div>
                            <div className={`account-page-status-pill ${profile.isLocked ? "locked" : profile.isActive ? "active" : "inactive"}`}>
                                {statusLabel}
                            </div>
                        </div>
                    </article>

                    <article className="account-page-card account-page-span-full">
                        <div className="account-page-card-header">
                            <span className="account-page-icon"><FiUser /></span>
                            <div>
                                <h2>Edit Profile</h2>
                                <p>Frontend parity for the backend profile screen.</p>
                            </div>
                        </div>

                        <form className="account-page-form-grid" onSubmit={handleProfileSubmit}>
                            <label>
                                <span>Full Name</span>
                                <input
                                    type="text"
                                    value={profile.fullName}
                                    onChange={(event) => handleProfileChange("fullName", event.target.value)}
                                    required
                                />
                            </label>
                            <label>
                                <span>Username</span>
                                <input type="text" value={profile.username} readOnly className="readonly" />
                            </label>
                            <label>
                                <span>Email</span>
                                <div className="account-page-input-with-icon">
                                    <FiMail />
                                    <input
                                        type="email"
                                        value={profile.email}
                                        onChange={(event) => handleProfileChange("email", event.target.value)}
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
                                        onChange={(event) => handleProfileChange("phoneNumber", event.target.value)}
                                    />
                                </div>
                            </label>
                            <label>
                                <span>Role</span>
                                <input type="text" value={profile.roleName} readOnly className="readonly" />
                            </label>
                            <label>
                                <span>Status</span>
                                <input type="text" value={statusLabel} readOnly className="readonly" />
                            </label>
                            <div className="account-page-actions">
                                <button type="submit" className="account-page-primary-btn" disabled={profileSaving}>
                                    <FiSave />
                                    <span>{profileSaving ? "Saving..." : "Save Changes"}</span>
                                </button>
                            </div>
                        </form>
                    </article>
                </div>
            )}
        </section>
    );
}

function normalizeProfile(value: unknown): CurrentUserProfile {
    const raw = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
    return {
        id: typeof raw.id === "number" ? raw.id : raw.id != null ? Number(raw.id) : null,
        username: typeof raw.username === "string" ? raw.username : "",
        fullName: typeof raw.fullName === "string" ? raw.fullName : "",
        email: typeof raw.email === "string" ? raw.email : "",
        phoneNumber: typeof raw.phoneNumber === "string" ? raw.phoneNumber : "",
        roleCode: typeof raw.roleCode === "string" ? raw.roleCode : "",
        roleName: typeof raw.roleName === "string" ? raw.roleName : "",
        isActive: Boolean(raw.isActive),
        isLocked: Boolean(raw.isLocked),
    };
}

function normalizeSettings(value: unknown): UserSettings {
    const raw = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
    return {
        emailNotifications: Boolean(raw.emailNotifications),
        smsNotifications: Boolean(raw.smsNotifications),
        marketingNotifications: Boolean(raw.marketingNotifications),
        twoFactorEnabled: Boolean(raw.twoFactorEnabled),
        loginAlerts: Boolean(raw.loginAlerts),
        allowMultipleSessions: Boolean(raw.allowMultipleSessions),
    };
}

function syncAuthUser(
    setUser: ((user: {
        id: string | null;
        username: string | null;
        fullName: string | null;
        roleCode: string | null;
        roleName: string | null;
        token: string | null;
        email: string | null;
        phoneNumber?: string | null;
        isActive?: boolean | null;
        isLocked?: boolean | null;
    } | null) => void) | undefined,
    token: string | null,
    profile: CurrentUserProfile,
) {
    if (!setUser) {
        return;
    }

    setUser({
        id: profile.id != null ? String(profile.id) : null,
        username: profile.username || null,
        fullName: profile.fullName || null,
        roleCode: profile.roleCode || null,
        roleName: profile.roleName || null,
        token,
        email: profile.email || null,
        phoneNumber: profile.phoneNumber || null,
        isActive: profile.isActive,
        isLocked: profile.isLocked,
    });
}