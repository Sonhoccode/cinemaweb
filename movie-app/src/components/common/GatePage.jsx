import React, { useState } from 'react';

const ACCESS_CODE = import.meta.env.VITE_ACCESS_CODE;
const STORAGE_KEY = 'hs_gate_until';
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function isUnlocked() {
  try {
    const until = Number(localStorage.getItem(STORAGE_KEY) || 0);
    return Date.now() < until;
  } catch {
    return false;
  }
}

export default function GatePage({ onUnlock }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState(false);
  const [shaking, setShaking] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (code === ACCESS_CODE) {
      try {
        localStorage.setItem(STORAGE_KEY, String(Date.now() + ONE_DAY_MS));
      } catch {}
      onUnlock();
      return;
    }

    setError(true);
    setShaking(true);
    setTimeout(() => setShaking(false), 500);
    setTimeout(() => setError(false), 2500);
    setCode('');
  };

  return (
    <div style={styles.page}>
      <div style={styles.grid} />
      <div style={styles.glowA} />
      <div style={styles.glowB} />

      <div style={{ ...styles.shell, ...(shaking ? styles.shake : {}) }}>
        <div style={styles.topbar}>
          <span style={styles.dot} />
          <span style={styles.dotMuted} />
          <span style={styles.dotMuted} />
          <span style={styles.topbarText}>Internal Access Console</span>
        </div>

        <div style={styles.header}>
          <div style={styles.badge}>SECURED ACCESS</div>
          <h1 style={styles.title}>Verification Required</h1>
          <p style={styles.desc}>
            This workspace is restricted. Enter the access code to continue.
          </p>
        </div>

        <div style={styles.panel}>
          <div style={styles.panelMeta}>
            <div>
              <div style={styles.metaLabel}>Status</div>
              <div style={styles.metaValue}>Locked</div>
            </div>
            <div>
              <div style={styles.metaLabel}>Mode</div>
              <div style={styles.metaValue}>Private</div>
            </div>
            <div>
              <div style={styles.metaLabel}>Scope</div>
              <div style={styles.metaValue}>Authorized only</div>
            </div>
          </div>

          <form onSubmit={handleSubmit} style={styles.form}>
            <label htmlFor="access-code" style={styles.label}>
              Access code
            </label>
            <div style={styles.inputWrap}>
              <span style={styles.prefix}>#</span>
              <input
                id="access-code"
                type="password"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Enter code"
                style={{
                  ...styles.input,
                  ...(error ? styles.inputError : {}),
                }}
                autoFocus
                autoComplete="off"
              />
            </div>

            <button type="submit" style={styles.button}>
              Continue
            </button>

            {error && <p style={styles.error}>Invalid access code.</p>}
          </form>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    position: 'fixed',
    inset: 0,
    overflow: 'hidden',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background:
      'radial-gradient(circle at top, rgba(56, 189, 248, 0.12), transparent 28%), linear-gradient(180deg, #0b1220 0%, #060b14 100%)',
    color: '#e5eefb',
    fontFamily: "'Inter', 'Segoe UI', sans-serif",
  },
  grid: {
    position: 'absolute',
    inset: 0,
    backgroundImage:
      'linear-gradient(rgba(148, 163, 184, 0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 163, 184, 0.08) 1px, transparent 1px)',
    backgroundSize: '48px 48px',
    maskImage: 'linear-gradient(180deg, rgba(0,0,0,0.9), rgba(0,0,0,0.25))',
    pointerEvents: 'none',
  },
  glowA: {
    position: 'absolute',
    top: '-10%',
    right: '-10%',
    width: 420,
    height: 420,
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(14,165,233,0.16) 0%, transparent 68%)',
    filter: 'blur(18px)',
    pointerEvents: 'none',
  },
  glowB: {
    position: 'absolute',
    bottom: '-15%',
    left: '-12%',
    width: 500,
    height: 500,
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)',
    filter: 'blur(24px)',
    pointerEvents: 'none',
  },
  shell: {
    position: 'relative',
    width: 'min(92vw, 520px)',
    borderRadius: 24,
    border: '1px solid rgba(148, 163, 184, 0.18)',
    background: 'rgba(8, 15, 28, 0.72)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    boxShadow: '0 30px 80px rgba(0, 0, 0, 0.45)',
    overflow: 'hidden',
  },
  shake: {
    animation: 'shake 0.5s cubic-bezier(.36,.07,.19,.97) both',
  },
  topbar: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '14px 18px',
    borderBottom: '1px solid rgba(148, 163, 184, 0.14)',
    background: 'rgba(255,255,255,0.02)',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: '50%',
    background: '#22c55e',
    boxShadow: '0 0 0 4px rgba(34,197,94,0.12)',
  },
  dotMuted: {
    width: 10,
    height: 10,
    borderRadius: '50%',
    background: 'rgba(148, 163, 184, 0.35)',
  },
  topbarText: {
    marginLeft: 8,
    fontSize: 12,
    letterSpacing: '0.12em',
    textTransform: 'uppercase',
    color: 'rgba(226, 232, 240, 0.62)',
  },
  header: {
    padding: '28px 28px 10px',
  },
  badge: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '6px 10px',
    borderRadius: 999,
    background: 'rgba(56, 189, 248, 0.12)',
    border: '1px solid rgba(56, 189, 248, 0.2)',
    color: '#7dd3fc',
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: '0.16em',
    textTransform: 'uppercase',
    marginBottom: 14,
  },
  title: {
    margin: 0,
    fontSize: 30,
    lineHeight: 1.1,
    letterSpacing: '-0.03em',
    color: '#f8fbff',
  },
  desc: {
    margin: '12px 0 0',
    color: 'rgba(203, 213, 225, 0.74)',
    fontSize: 14.5,
    lineHeight: 1.7,
  },
  panel: {
    padding: '18px 28px 28px',
  },
  panelMeta: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    background: 'rgba(15, 23, 42, 0.72)',
    border: '1px solid rgba(148, 163, 184, 0.12)',
    marginBottom: 18,
  },
  metaLabel: {
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: '0.12em',
    color: 'rgba(148, 163, 184, 0.72)',
    marginBottom: 6,
  },
  metaValue: {
    fontSize: 13,
    fontWeight: 700,
    color: '#e2e8f0',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  label: {
    fontSize: 13,
    fontWeight: 600,
    color: 'rgba(226, 232, 240, 0.82)',
  },
  inputWrap: {
    position: 'relative',
  },
  prefix: {
    position: 'absolute',
    top: '50%',
    left: 14,
    transform: 'translateY(-50%)',
    color: 'rgba(148, 163, 184, 0.7)',
    pointerEvents: 'none',
    fontWeight: 700,
  },
  input: {
    width: '100%',
    boxSizing: 'border-box',
    padding: '14px 16px 14px 36px',
    borderRadius: 14,
    border: '1px solid rgba(148, 163, 184, 0.18)',
    background: 'rgba(2, 6, 23, 0.8)',
    color: '#f8fbff',
    outline: 'none',
    fontSize: 15,
    letterSpacing: '0.08em',
    transition: 'border-color 0.2s, box-shadow 0.2s, transform 0.2s',
  },
  inputError: {
    borderColor: 'rgba(248, 113, 113, 0.8)',
    boxShadow: '0 0 0 3px rgba(248, 113, 113, 0.12)',
  },
  button: {
    marginTop: 4,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
    border: 'none',
    borderRadius: 14,
    background: 'linear-gradient(135deg, #38bdf8 0%, #2563eb 100%)',
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 700,
    letterSpacing: '0.02em',
    cursor: 'pointer',
    boxShadow: '0 10px 30px rgba(37, 99, 235, 0.28)',
  },
  error: {
    margin: '2px 0 0',
    color: '#fda4af',
    fontSize: 13,
  },
};
