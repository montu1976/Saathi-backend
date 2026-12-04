import {
  Mail,
  MessageCircle,
  LogIn,
  UserPlus,
  ShieldCheck,
  KeyRound
} from "lucide-react";
import { Button } from "./ui/index.js";

export default function AuthCard({
  authProvider,
  authMode,
  email,
  password,
  phone,
  otp,
  otpStage,
  emailResetStage,
  resetOtp,
  resetNewPassword,
  whatsappConfigured,
  authError,
  authInfo,
  hasProfessionalDeepLink,
  onProviderChange,
  onEmailChange,
  onPasswordChange,
  onPhoneChange,
  onOtpChange,
  onResetOtpChange,
  onResetNewPasswordChange,
  onAuth,
  onToggleAuthMode,
  onForgotPassword,
  onRequestPasswordReset,
  onResetPassword,
  onCancelPasswordReset,
  onRequestOtp,
  onVerifyOtp,
  onGuest,
  onPrivacy
}) {
  const showEmailLogin = authProvider === "email" && emailResetStage === "idle";
  const showForgotRequest =
    authProvider === "email" && emailResetStage === "request";
  const showForgotVerify =
    authProvider === "email" && emailResetStage === "verify";

  return (
    <div className="auth-card auth-card-compact">
      <p className="mode-info auth-tagline">
        Login to save chats, or continue as guest.
      </p>

      <div className="auth-tabs">
        <Button
          variant={authProvider === "email" ? "primary" : "ghost"}
          size="compact"
          active={authProvider === "email"}
          aria-pressed={authProvider === "email"}
          icon={Mail}
          onClick={() => onProviderChange("email")}
        >
          Email
        </Button>
        <Button
          variant={authProvider === "whatsapp" ? "primary" : "ghost"}
          size="compact"
          active={authProvider === "whatsapp"}
          aria-pressed={authProvider === "whatsapp"}
          icon={MessageCircle}
          onClick={() => onProviderChange("whatsapp")}
        >
          WhatsApp {whatsappConfigured ? "✓" : ""}
        </Button>
      </div>

      {showEmailLogin && (
        <div className="auth-row">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={e => onEmailChange(e.target.value)}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={e => onPasswordChange(e.target.value)}
          />
          {authMode === "login" && (
            <button
              type="button"
              className="text-link forgot-password-link"
              onClick={onForgotPassword}
            >
              Forgot password?
            </button>
          )}
          <Button
            variant="primary"
            size="compact"
            icon={authMode === "login" ? LogIn : UserPlus}
            onClick={onAuth}
          >
            {authMode === "login" ? "Login" : "Create Account"}
          </Button>
          <Button variant="ghost" size="compact" onClick={onToggleAuthMode}>
            {authMode === "login" ? "Need account?" : "Have account?"}
          </Button>
        </div>
      )}

      {showForgotRequest && (
        <div className="auth-row">
          <p className="auth-reset-hint">
            Enter your email and we&apos;ll send a reset code.
          </p>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={e => onEmailChange(e.target.value)}
          />
          <Button
            variant="primary"
            size="compact"
            icon={Mail}
            onClick={onRequestPasswordReset}
          >
            Send reset code
          </Button>
          <Button variant="ghost" size="compact" onClick={onCancelPasswordReset}>
            Back to login
          </Button>
        </div>
      )}

      {showForgotVerify && (
        <div className="auth-row">
          <p className="auth-reset-hint">
            Enter the code sent to <strong>{email}</strong>
          </p>
          <input
            type="text"
            placeholder="6-digit code"
            inputMode="numeric"
            maxLength={6}
            value={resetOtp}
            onChange={e => onResetOtpChange(e.target.value)}
          />
          <input
            type="password"
            placeholder="New password (min 6 chars)"
            value={resetNewPassword}
            onChange={e => onResetNewPasswordChange(e.target.value)}
          />
          <Button
            variant="primary"
            size="compact"
            icon={KeyRound}
            onClick={onResetPassword}
          >
            Reset password
          </Button>
          <Button variant="ghost" size="compact" onClick={onRequestPasswordReset}>
            Resend code
          </Button>
          <Button variant="ghost" size="compact" onClick={onCancelPasswordReset}>
            Back to login
          </Button>
        </div>
      )}

      {authProvider === "whatsapp" && (
        <div className="auth-row auth-row-phone">
          <input
            className="input-phone"
            type="tel"
            inputMode="tel"
            placeholder="10-digit mobile"
            value={phone}
            onChange={e => onPhoneChange(e.target.value)}
          />
          {otpStage === "verify" && (
            <input
              className="input-otp"
              placeholder="OTP"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={e => onOtpChange(e.target.value)}
            />
          )}
          {otpStage === "request" ? (
            <Button variant="primary" size="compact" icon={MessageCircle} onClick={onRequestOtp}>
              Send OTP
            </Button>
          ) : (
            <Button variant="primary" size="compact" icon={ShieldCheck} onClick={onVerifyOtp}>
              Verify OTP
            </Button>
          )}
        </div>
      )}

      {authError && <p className="auth-error auth-msg">{authError}</p>}
      {authInfo && !authError && <p className="auth-info auth-msg">{authInfo}</p>}
      {hasProfessionalDeepLink && (
        <p className="auth-info auth-msg">
          Professional link — use WhatsApp login with your assigned number.
        </p>
      )}
      {!hasProfessionalDeepLink && (
        <Button variant="secondary" size="compact" onClick={onGuest}>
          Continue as Guest
        </Button>
      )}

      <button type="button" className="privacy-link" onClick={onPrivacy}>
        Privacy Policy
      </button>
    </div>
  );
}
