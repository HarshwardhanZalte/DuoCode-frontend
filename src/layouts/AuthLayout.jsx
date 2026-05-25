export default function AuthLayout({ children }) {
  return (
    <div className="auth-layout">
      <style>{`
        .auth-layout {
          min-height: 100vh;
          background: #080b14;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
          position: relative;
          overflow: hidden;
        }
        .auth-bg {
          position: absolute;
          inset: 0;
          background-image:
            radial-gradient(ellipse 80% 60% at 20% 30%, rgba(99,102,241,0.12) 0%, transparent 60%),
            radial-gradient(ellipse 60% 50% at 80% 70%, rgba(139,92,246,0.1) 0%, transparent 60%),
            radial-gradient(ellipse 40% 30% at 50% 100%, rgba(6,182,212,0.06) 0%, transparent 60%);
          pointer-events: none;
        }
        .auth-grid {
          position: absolute;
          inset: 0;
          background-image: linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px);
          background-size: 40px 40px;
          pointer-events: none;
        }
        .auth-content {
          position: relative;
          width: 100%;
          max-width: 420px;
          z-index: 1;
        }
        .auth-logo {
          text-align: center;
          margin-bottom: 32px;
        }
        .auth-logo-icon {
          width: 60px;
          height: 60px;
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          border-radius: 18px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 28px;
          margin-bottom: 16px;
          box-shadow: 0 0 30px rgba(99,102,241,0.4);
        }
        .auth-logo-title {
          font-size: 28px;
          font-weight: 800;
          letter-spacing: -0.03em;
          background: linear-gradient(135deg, #818cf8, #a78bfa, #06b6d4);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        .auth-logo-sub {
          color: #475569;
          font-size: 13px;
          margin-top: 4px;
        }
      `}</style>
      <div className="auth-bg" />
      <div className="auth-grid" />
      <div className="auth-content">
        <div className="auth-logo">
          <div className="auth-logo-icon">⚡</div>
          <h1 className="auth-logo-title">DuoCode</h1>
          <p className="auth-logo-sub">Private Developer Workspace</p>
        </div>
        {children}
      </div>
    </div>
  )
}
