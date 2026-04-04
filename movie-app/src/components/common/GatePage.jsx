import React, { useState } from 'react';

const ACCESS_CODE = import.meta.env.VITE_ACCESS_CODE;
const STORAGE_KEY = 'hs_gate_until';
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function isUnlocked() {
  const until = Number(localStorage.getItem(STORAGE_KEY) || 0);
  return Date.now() < until;
}

export default function GatePage({ onUnlock }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState(false);
  const [shaking, setShaking] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (code === ACCESS_CODE) {
      localStorage.setItem(STORAGE_KEY, String(Date.now() + ONE_DAY_MS));
      onUnlock();
    } else {
      setError(true);
      setShaking(true);
      setTimeout(() => setShaking(false), 500);
      setTimeout(() => setError(false), 2500);
      setCode('');
    }
  };

  return (
    <div style={styles.overlay}>
      {/* Animated background blobs */}
      <div style={styles.blob1} />
      <div style={styles.blob2} />

      <div style={{ ...styles.card, ...(shaking ? styles.shake : {}) }}>
        {/* Logo / Icon */}
        <div style={styles.iconWrap}>
          <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M15 10l4.553-2.069A1 1 0 0121 8.82v6.362a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h10a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>

        <p style={styles.label}>TRUY CẬP RIÊNG TƯ</p>

        <h1 style={styles.title}>CinemaWeb</h1>

        <p style={styles.desc}>
          Đây là web xem phim cá nhân của <strong style={styles.highlight}>Hoàng Sơn</strong>.
          <br />
          Vui lòng liên hệ <strong style={styles.highlight}>hson</strong> để lấy mã vào trang.
        </p>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.inputWrap}>
            <svg style={styles.lockIcon} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0110 0v4"/>
            </svg>
            <input
              type="password"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Nhập mã truy cập..."
              style={{
                ...styles.input,
                ...(error ? styles.inputError : {}),
              }}
              autoFocus
              autoComplete="off"
            />
          </div>

          {error && (
            <p style={styles.errorMsg}>
              ❌ Mã không đúng. Vui lòng thử lại.
            </p>
          )}

          <button type="submit" style={styles.btn}>
            Vào Trang
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ marginLeft: 8 }}>
              <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── Styles ───────────────────────────────────────────────
const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'radial-gradient(ellipse at 60% 40%, #0d1117 0%, #020409 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    overflow: 'hidden',
    fontFamily: "'Inter', 'Segoe UI', sans-serif",
  },
  blob1: {
    position: 'absolute',
    top: '-15%',
    right: '-10%',
    width: 500,
    height: 500,
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(99,102,241,0.18) 0%, transparent 70%)',
    filter: 'blur(40px)',
    animation: 'float 8s ease-in-out infinite',
    pointerEvents: 'none',
  },
  blob2: {
    position: 'absolute',
    bottom: '-15%',
    left: '-10%',
    width: 450,
    height: 450,
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(14,165,233,0.14) 0%, transparent 70%)',
    filter: 'blur(40px)',
    animation: 'float 10s ease-in-out infinite reverse',
    pointerEvents: 'none',
  },
  card: {
    position: 'relative',
    background: 'rgba(255,255,255,0.04)',
    backdropFilter: 'blur(24px)',
    WebkitBackdropFilter: 'blur(24px)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 24,
    padding: '48px 40px',
    maxWidth: 420,
    width: '90%',
    textAlign: 'center',
    boxShadow: '0 32px 80px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.06)',
  },
  shake: {
    animation: 'shake 0.5s cubic-bezier(.36,.07,.19,.97) both',
  },
  iconWrap: {
    width: 64,
    height: 64,
    background: 'linear-gradient(135deg, rgba(99,102,241,0.3) 0%, rgba(14,165,233,0.2) 100%)',
    border: '1px solid rgba(99,102,241,0.4)',
    borderRadius: 16,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 20px',
    color: '#a5b4fc',
  },
  label: {
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: '0.18em',
    color: 'rgba(165,180,252,0.7)',
    margin: '0 0 10px',
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 32,
    fontWeight: 800,
    color: '#ffffff',
    margin: '0 0 18px',
    background: 'linear-gradient(135deg, #e2e8f0 0%, #a5b4fc 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
  },
  desc: {
    fontSize: 14.5,
    color: 'rgba(203,213,225,0.75)',
    lineHeight: 1.7,
    margin: '0 0 32px',
  },
  highlight: {
    color: '#a5b4fc',
    fontWeight: 600,
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  inputWrap: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  },
  lockIcon: {
    position: 'absolute',
    left: 14,
    color: 'rgba(148,163,184,0.6)',
    pointerEvents: 'none',
  },
  input: {
    width: '100%',
    padding: '13px 16px 13px 40px',
    background: 'rgba(0,0,0,0.35)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 12,
    color: '#e2e8f0',
    fontSize: 15,
    outline: 'none',
    letterSpacing: '0.08em',
    transition: 'border-color 0.2s, box-shadow 0.2s',
    boxSizing: 'border-box',
  },
  inputError: {
    borderColor: 'rgba(239,68,68,0.7)',
    boxShadow: '0 0 0 3px rgba(239,68,68,0.12)',
  },
  errorMsg: {
    fontSize: 13,
    color: '#f87171',
    margin: '2px 0',
    animation: 'fadeIn 0.2s ease',
  },
  btn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '13px 24px',
    background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
    color: '#ffffff',
    border: 'none',
    borderRadius: 12,
    fontSize: 15,
    fontWeight: 700,
    cursor: 'pointer',
    transition: 'transform 0.15s, box-shadow 0.15s',
    boxShadow: '0 4px 20px rgba(99,102,241,0.4)',
    marginTop: 4,
  },
};
