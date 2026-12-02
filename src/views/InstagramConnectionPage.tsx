"use client";

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { getAutomationConnection, connectInstagram, reconnectInstagram, disconnectInstagram } from '@/api/services';
import { onReconnectRequired } from '@/api/api';
import type { AutomationConnectionDTO } from '@/api/types';
import WorkspaceIcon from '@/components/workspace/WorkspaceIcon';
import '../styles/pages/Workspace.css';

/** Instagram-only connection UI; uses the existing OAuth endpoints and return path. */
export default function InstagramConnectionPage() {
  const params = useSearchParams();
  const [connection, setConnection] = useState<AutomationConnectionDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<'connect' | 'disconnect' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [statusFailed, setStatusFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setStatusFailed(false);
    setError(null);
    try { setConnection(await getAutomationConnection()); }
    catch { setStatusFailed(true); setError('We couldn’t check your Instagram connection. Please try again.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => onReconnectRequired((platform) => {
    if (platform === 'instagram') {
      setConnection((current) => current ? { ...current, active: false, status: 'TOKEN_EXPIRED' } : current);
      setError('Your Instagram connection needs to be renewed. Reconnect to continue.');
    }
  }), []);

  const connected = Boolean(connection?.active);
  const needsReconnect = Boolean(connection && !connection.active && connection.status !== 'DISCONNECTED');
  const callbackError = params.get('instagram') === 'error';
  const callbackConnected = params.get('instagram') === 'connected';

  const handleConnect = async () => {
    if (busy) return;
    setBusy('connect');
    setError(null);
    try {
      const result = await (needsReconnect ? reconnectInstagram() : connectInstagram());
      window.location.href = result.authorizationUrl;
    } catch {
      setError('We couldn’t open Instagram. Please refresh your connection status and try again.');
      setBusy(null);
    }
  };

  const handleDisconnect = async () => {
    if (busy || !window.confirm('Disconnect Instagram? Your automations will stop running.')) return;
    setBusy('disconnect');
    setError(null);
    try { await disconnectInstagram(); setConnection(null); setNotice('Instagram disconnected.'); }
    catch { setError('We couldn’t disconnect Instagram. Please try again.'); }
    finally { setBusy(null); }
  };

  return (
    <div className="ws-page ws-page--connection">
      <Link href="/influencer/automations" className="ws-back">← Back to Instagram DM</Link>
      <header className="ws-heading"><div><span className="ws-eyebrow">YOUR INSTAGRAM CONNECTION</span><h1>One connection. Fewer manual replies.</h1><p>Connect the account you want to use for Instagram DM Automation.</p></div></header>
      {(error || callbackError) && <div className="ws-notice" role="alert"><p>{error || 'Instagram couldn’t connect. Please try again.'}</p><button type="button" disabled={loading || Boolean(busy)} onClick={() => void load()}>Refresh status</button></div>}
      {(notice || callbackConnected) && !error && !callbackError && <div className="ws-notice ws-notice--success" role="status"><p>{notice || 'Instagram connected successfully.'}</p></div>}
      <section className="ws-panel ws-connect-card" aria-busy={loading}>
        <div className="ws-connect-card__brand"><WorkspaceIcon name="instagram" /></div>
        <div className="ws-connect-card__heading"><h2>{loading ? 'Checking your Instagram…' : statusFailed ? 'Connection status unavailable' : connection?.username ? `@${connection.username}` : 'Connect Instagram'}</h2><span className={`ws-status${connected ? ' ws-status--good' : ''}`}>{loading ? 'Loading…' : statusFailed ? 'Please retry' : connected ? 'Connected' : needsReconnect ? 'Reconnect needed' : 'Not connected'}</span></div>
        <p>{statusFailed ? 'Refresh your status before making any changes.' : connected ? 'Manage your comment-to-DM automations using this connected account.' : needsReconnect ? 'Renew your Instagram connection to resume your automations.' : 'Use an Instagram professional account—Creator or Business—to set up automatic comment replies and DMs.'}</p>
        {connected && !connection?.webhookSubscribed && <div className="ws-notice"><p>Your account is connected, but webhook delivery is not active. Check the account status in Instagram DM before relying on automatic replies.</p></div>}
        <div className="ws-connect-card__actions">{statusFailed ? <button className="ws-button ws-button--primary" type="button" onClick={() => void load()} disabled={loading}>Try again</button> : connected ? <><Link href="/influencer/automations" className="ws-button ws-button--primary">Open Instagram DM<WorkspaceIcon name="arrow" /></Link><button className="ws-button ws-button--subtle" type="button" disabled={Boolean(busy) || loading} onClick={handleDisconnect}>{busy === 'disconnect' ? 'Disconnecting…' : 'Disconnect'}</button></> : <button className="ws-button ws-button--primary" type="button" disabled={loading || Boolean(busy)} onClick={handleConnect}><WorkspaceIcon name="instagram" />{busy === 'connect' ? 'Opening Instagram…' : needsReconnect ? 'Reconnect Instagram' : 'Connect Instagram'}</button>}</div>
        <div className="ws-connect-card__details"><h3>What this connection enables</h3><ul><li><WorkspaceIcon name="check" /> Choose posts and reels for your automations</li><li><WorkspaceIcon name="check" /> Reply to keyword comments and send DMs</li><li><WorkspaceIcon name="check" /> Use the existing follow-to-unlock option</li></ul></div>
        <p className="ws-connect-card__footnote">You can disconnect your account at any time.</p>
      </section>
    </div>
  );
}
