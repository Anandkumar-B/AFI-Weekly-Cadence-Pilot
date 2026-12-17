import { useState } from 'react';
import { useAuth } from '../auth';
import { DEMO_PASSWORD } from '../data/seed';

export default function Login() {
  const { login } = useAuth();
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="login">
      <form className="card" onSubmit={(e) => { e.preventDefault(); setErr(login(u, p)); }}>
        <h1>AFI Weekly Cadence</h1>
        <p className="muted">Prototype with demo data</p>
        <label>Username<input value={u} onChange={(e) => setU(e.target.value)} autoFocus autoCapitalize="none" /></label>
        <label>Password<input type="password" value={p} onChange={(e) => setP(e.target.value)} /></label>
        {err && <p className="error">{err}</p>}
        <button className="primary" type="submit">Sign in</button>
        <details className="demo-users">
          <summary>Demo logins (password: {DEMO_PASSWORD})</summary>
          <ul>
            <li><code>anand</code> admin and presenter</li>
            <li><code>presenter</code> presenter only</li>
            <li><code>Chennaione_mgr</code> location manager, Chennai One</li>
            <li><code>Featherlite_tm</code> team member, Featherlite</li>
            <li>Same pattern for every location code, for example <code>MBP152_mgr</code> or <code>Egypt_tm</code></li>
          </ul>
        </details>
      </form>
    </div>
  );
}
