"use client";

import AuthModal from '../common/AuthModal';
import VoxlaeLogo from '../common/VoxlaeLogo';
import { Link, useNavigate, useSearchParams } from '@/lib/router';
import { FEATURES } from '@/config/features';
import '../../styles/pages/AuthPage.css';

function AuthArtwork() {
  return <div className="auth-art" aria-hidden="true">
    <div className="auth-art__orbit" /><div className="auth-art__orbit auth-art__orbit--outer" />
    <div className="auth-art__conversation">
      <div className="auth-art__window"><span /><span /><span /><b>GOOD CONVERSATIONS START HERE</b></div>
      <div className="auth-art__comment"><span>m</span><div><b>maya</b><p>Love this. Can you send me the link?</p></div><i>♡</i></div>
      <div className="auth-art__connection"><span />Your automation<span /></div>
      <div className="auth-art__reply"><span>↗</span><div><b>A little closer to your audience.</b><p>Here you go! These are my favourites.</p><div>Explore the collection <span>→</span></div></div></div>
      <div className="auth-art__caption">Example comment-to-DM workflow</div>
    </div>
    <div className="auth-art__note auth-art__note--insights"><span>↗</span><div><b>Know what connects.</b><p>Content insights, in one place.</p></div></div>
    <div className="auth-art__note auth-art__note--time"><span>✳</span><div><b>More space to create.</b><p>Let your tools do the follow-up.</p></div></div>
  </div>;
}

export default function AuthPage({ mode }: { mode: 'signin' | 'signup' }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const inviteToken = mode === 'signup' ? params.get('invite') ?? undefined : undefined;
  return (
    <div className="auth-page">
      <aside className="auth-page__brand" aria-label="About your Voxlae workspace">
        <div className="auth-page__blob auth-page__blob--1" /><div className="auth-page__blob auth-page__blob--2" />
        <Link to="/" className="auth-page__logo" aria-label="Voxlae home"><VoxlaeLogo size={34} darkMode /></Link>
        <div className="auth-page__pitch">
          <span className="auth-page__eyebrow">{FEATURES.waitlist ? 'EARLY ACCESS. YOUR NEXT CHAPTER.' : 'YOUR CONTENT. YOUR COMMUNITY. YOUR SPACE.'}</span>
          <h2>Turn your influence<br />into <span>your own business.</span></h2>
          <p>Make stronger connections. Understand your content.<br className="auth-page__desktop-break" /> Create more room for what comes next.</p>
          <AuthArtwork />
          <div className="auth-page__capabilities"><span>DM automation</span><span>Content analytics</span><span>Creator commerce <small>Coming soon</small></span></div>
        </div>
        <p className="auth-page__fine">Built for your next chapter. <span>© {new Date().getFullYear()} Voxlae</span></p>
      </aside>
      <main className="auth-page__main">
        <div className="auth-page__topbar"><Link to="/" className="auth-page__logo auth-page__logo--mobile" aria-label="Voxlae home"><VoxlaeLogo size={30} /></Link><Link to="/" className="auth-page__back">← Back to home</Link></div>
        <div className="auth-page__card-wrap"><div className="auth-page__form-shell"><span className="auth-page__form-kicker">{mode === 'signin' ? 'PICK UP WHERE YOU LEFT OFF' : 'MAKE ROOM FOR WHAT’S NEXT'}</span><AuthModal isOpen variant="page" mode={mode} inviteToken={inviteToken} onClose={() => navigate('/')} /></div></div>
        <nav className="auth-page__legal" aria-label="Legal"><Link to="/privacy">Privacy policy</Link><span aria-hidden="true">·</span><Link to="/terms">Terms of service</Link></nav>
      </main>
    </div>
  );
}
