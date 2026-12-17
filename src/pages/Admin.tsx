import { useState } from 'react';
import type { AfiUpdate } from '../types';
import { useDB, afiFor, saveAfi, deleteAfi, copyAfiForward, saveSettings, resetDemo } from '../data/store';
import { currentWeekId, fmtDate } from '../lib/dates';

export default function Admin() {
  const db = useDB();
  const wk = currentWeekId();
  const { items, copiedFrom } = afiFor(wk);
  const [draft, setDraft] = useState<AfiUpdate | null>(null);
  const s = db.settings;
  return (
    <div>
      <h2>Admin</h2>
      <div className="card">
        <h3>AFI organization updates for {fmtDate(wk)}</h3>
        {copiedFrom && (
          <p className="comment">Nothing entered yet. Last week's updates are shown below. <button onClick={() => copyAfiForward(wk)}>Copy them to this week to edit</button></p>
        )}
        <ol className="afi-list">
          {items.map((a) => (
            <li key={a.id}>
              <strong>{a.title}</strong><p>{a.body}</p>
              {!copiedFrom && <><button className="link" onClick={() => setDraft(a)}>Edit</button> <button className="link" onClick={() => deleteAfi(a.id)}>Delete</button></>}
            </li>
          ))}
        </ol>
        {!copiedFrom && <button onClick={() => setDraft({ id: `A-${Date.now()}`, weekId: wk, title: '', body: '' })}>Add update</button>}
        {draft && (
          <div className="card">
            <label>Title<input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></label>
            <label>Update<textarea rows={3} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} /></label>
            <div className="actions">
              <button onClick={() => setDraft(null)}>Cancel</button>
              <button className="primary" disabled={!draft.title.trim()} onClick={() => { saveAfi(draft); setDraft(null); }}>Save</button>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <h3>Deadlines (IST)</h3>
        <div className="grid3">
          <label>Team submit (Tuesday)<input type="time" value={s.submitDue.time} onChange={(e) => saveSettings({ ...s, submitDue: { ...s.submitDue, time: e.target.value } })} /></label>
          <label>Manager review (Wednesday)<input type="time" value={s.reviewDue.time} onChange={(e) => saveSettings({ ...s, reviewDue: { ...s.reviewDue, time: e.target.value } })} /></label>
          <label>Lock / meeting start (Wednesday)<input type="time" value={s.lockTime} onChange={(e) => saveSettings({ ...s, lockTime: e.target.value })} /></label>
        </div>
      </div>

      <div className="card">
        <h3>Locations ({db.locations.length})</h3>
        <div className="table-wrap">
          <table className="tasks">
            <thead><tr><th>Code</th><th>Country</th><th>State</th><th>City</th><th>Location</th><th>Building</th><th>Floor</th></tr></thead>
            <tbody>{db.locations.map((l) => <tr key={l.code}><td>{l.code}</td><td>{l.country}</td><td>{l.state}</td><td>{l.city}</td><td>{l.location}</td><td>{l.building}</td><td>{l.floor}</td></tr>)}</tbody>
          </table>
        </div>
        <p className="muted small">Editing and Excel import of locations comes in phase 4.</p>
      </div>

      <div className="card">
        <h3>Demo data</h3>
        <p className="muted">Demo mode keeps data in this browser only. Reset puts the sample data back.</p>
        <button className="danger" onClick={() => { if (confirm('Reset all demo data in this browser?')) resetDemo(); }}>Reset demo data</button>
      </div>
    </div>
  );
}
