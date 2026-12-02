"use client";

import React from 'react';
import { useNavigate } from '@/lib/router';
import { useUser } from '../../context/UserContext';
import { buildRoleRoute } from '../../utils/roleRoutes';
import WorkspaceIcon from '../workspace/WorkspaceIcon';
import '../../styles/components/InstagramConnectCard.css';

/** Presentation only. The connection button keeps the existing route and OAuth flow. */
const ConnectGate: React.FC = () => {
  const navigate = useNavigate();
  const { activeRole } = useUser();
  return <section className="ig-connect" aria-labelledby="ig-connect-title">
    <div className="ig-connect__copy"><span className="ig-connect__eyebrow"><WorkspaceIcon name="instagram"/> INSTAGRAM DM AUTOMATION</span><h1 id="ig-connect-title">Your next reply<br/><em>starts here.</em></h1><p>Connect Instagram and turn keyword comments into personal replies and DMs—without doing it all by hand.</p>
      <ul>{[{title:'Send the link, automatically',text:'Reply publicly and deliver your link in a DM.'},{title:'Choose where it runs',text:'Pick specific posts and reels, or apply it across posts.'},{title:'Make it yours',text:'Write your replies and use the optional follow-to-unlock step.'}].map(feature=><li key={feature.title}><span><WorkspaceIcon name="check"/></span><div><strong>{feature.title}</strong><p>{feature.text}</p></div></li>)}</ul>
      <button type="button" className="autos-btn autos-btn-primary ig-connect__button" onClick={()=>navigate(buildRoleRoute(activeRole,'platforms'))}><WorkspaceIcon name="instagram"/> Connect Instagram<WorkspaceIcon name="arrow"/></button><span className="ig-connect__note">For Instagram Creator and Business accounts. Disconnect anytime.</span>
    </div>
    <div className="ig-connect__visual" aria-label="Example: a keyword comment leads to an automatic direct message"><span className="ig-connect__example">A SIMPLE CONNECTION. A LOT LESS REPLYING.</span><div className="ig-connect__comment"><span aria-hidden="true">M</span><div><strong>A comment on your reel</strong><p>“Could you send the link?”</p></div><WorkspaceIcon name="message"/></div><div className="ig-connect__path"><span/><WorkspaceIcon name="bolt"/><span/></div><div className="ig-connect__dm"><span><WorkspaceIcon name="instagram"/> Your automatic DM</span><p>Of course! Here’s everything I shared.</p><div><WorkspaceIcon name="link"/> Explore my recommendations <span aria-hidden="true">↗</span></div></div><div className="ig-connect__caption"><span aria-hidden="true">✳</span><p>You create the content.<br/><strong>Keep the conversation going.</strong></p></div><small>Example workflow · Your words. Your links.</small></div>
  </section>;
};
export default ConnectGate;
