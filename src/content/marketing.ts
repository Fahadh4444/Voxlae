export type MarketingPage = {
  title: string; description: string; heading: string; eyebrow: string; answer: string;
  updatedAt: string;
  sections: { heading: string; body: string; points?: string[] }[];
  comparison?: { competitor: string; rows: [string, string, string][]; sources: { label: string; url: string }[] };
  faqs: { question: string; answer: string }[];
};

const updatedAt = '2026-11-12';
const access = 'Voxlae is in early access. Signup may lead to the waitlist. Instagram automation requires the feature to be enabled, a supported account, and the necessary permissions.';

export const MARKETING_PAGES: Record<string, MarketingPage> = {
  'instagram-comment-to-dm': {
    updatedAt, eyebrow: 'INSTAGRAM DM', title: 'Instagram Comment to DM Automation for Creators | Voxlae',
    description: 'Send your link by DM when someone comments a keyword. Explore Voxlae’s Instagram automation and connect the conversation to your creator Store.',
    heading: 'Turn “send me the link” into a conversation.',
    answer: 'Instagram comment-to-DM automation sends a configured private reply when someone leaves a matching comment. Voxlae brings this workflow and your creator Store into the same workspace, so you can send people to a collection of your recommendations.',
    sections: [
      { heading: 'Choose the comment. Write the reply.', body: 'Use the supported post or reel targets in the automation builder, choose a keyword matching rule, and write the message your audience should receive.', points: ['Choose any-comment, contains, or exact-word matching where supported.', 'Use a clear keyword that matches the caption on your post.', 'Send a relevant link, such as your published Voxlae Store.'] },
      { heading: 'Give the link somewhere useful to go.', body: 'A Store can group your links and external product recommendations under collection headings. Update and publish your Store as your recommendations change, while keeping the same public address.' },
      { heading: 'Check access before you promise a reply.', body: access, points: ['Delivery depends on Instagram permissions, account eligibility and platform limits.', 'Voxlae does not promise unlimited messages or unrestricted Instagram actions.', 'A caption alone does not turn on an automation. Configure and test the matching rule first.'] },
    ],
    faqs: [
      { question: 'Does Voxlae write AI replies?', answer: 'No. You choose the supported trigger, matching rule and reply content yourself.' },
      { question: 'Can I send my Store link?', answer: 'Yes. Publish your Store, copy its /s/name address and use it in the reply you configure.' },
      { question: 'Is a DM the same as a sale?', answer: 'No. A sent message or Store click does not confirm a purchase, commission or payout.' },
    ],
  },
  'link-in-bio-store': {
    updatedAt, eyebrow: 'YOUR CREATOR STORE', title: 'Link in Bio Store for Creators: Links & Picks | Voxlae',
    description: 'Build a creator Store for links and external product recommendations. Customize 24 themes and three layouts, publish when ready, and track visits and clicks.',
    heading: 'Give your recommendations a home that feels like you.',
    answer: 'A Voxlae Store is a public page for your links, collections and external product recommendations at voxlae.com/s/yourname. Customize its appearance, save a private draft and publish when you are ready to share it.',
    sections: [
      { heading: 'Start with what your audience already asks for.', body: 'Add your favourite products, useful resources and links to your work. Product cards open the external destination; any purchase happens there.', points: ['Organize links and picks under collection headings.', 'Reorder, hide or update items without changing your public address.', 'Add your profile, social links, avatar and cover.'] },
      { heading: 'Make your Store your own.', body: 'Choose from 24 themes, three layouts and six font stacks. Adjust corners, link styles, backgrounds and accent colour. The same renderer powers your preview and published Store.' },
      { heading: 'Publish deliberately. Learn from clicks.', body: 'Saving changes keeps them private until you publish. Analytics show browser-session visits, distinct item clicks per session, source hostnames and device categories over 7, 30 or 90 days. These counts do not identify unique people or verify sales.' },
      { heading: 'Native commerce comes later.', body: 'Checkout, paid downloads, paid meeting bookings and creator payouts are planned. You can share links to external destinations today; Voxlae does not process those purchases.' },
    ],
    faqs: [
      { question: 'Can I use affiliate links?', answer: 'Yes, you can add existing affiliate URLs. Your affiliate program determines eligibility, disclosure requirements and commissions; Voxlae does not verify earnings.' },
      { question: 'Can I change my Store address?', answer: 'Yes. You can change your Store address in Store settings once every 14 days. Your old address redirects to the new one for 30 days, then becomes available to others. You can edit the display name and content anytime.' },
      { question: 'Will my Store appear in Google?', answer: 'Indexing is never guaranteed. Search visibility requires your permission, a verified email, a bio of at least 20 characters and at least three visible destination links. Smaller published Stores remain shareable.' },
    ],
  },
  'manychat-alternative': {
    updatedAt, eyebrow: 'COMPARE YOUR WORKFLOW', title: 'Manychat Alternative for Instagram Creators | Voxlae',
    description: 'Compare Voxlae and Manychat for an Instagram comment-to-DM workflow. See the differences, current limits and when each tool may fit your needs.',
    heading: 'A Manychat alternative built around your creator business.',
    answer: 'Bring your Instagram replies and product recommendations into one creator workspace. Voxlae helps you send the link your audience asks for, give your picks a home, and make that home feel like your brand.',
    sections: [
      { heading: 'Put a Store behind your next reply.', body: 'When someone asks for your recommendations, send them to a collection you control. Your Store can hold product picks, resources and links, while your configured Instagram replies help people find it.' },
      { heading: 'Keep your identity in the details.', body: 'Choose from 24 Store themes, three layouts and six font stacks. Edit privately, check your preview and publish the version you want your audience to see.', points: ['Your own public Store address.', 'Private drafts with deliberate publishing.', 'Store visits and item clicks in your workspace.'] },
      { heading: 'Build your first Voxlae workflow.', body: 'Create your workspace, prepare your Store and connect a supported Instagram account when automation is available to you. Recreate the matching rule and reply you need, then test before sharing. '+access },
    ],
    comparison: { competitor: 'Manychat', rows: [
      ['Instagram comment replies by DM', 'Supported where enabled', 'Advertised'],
      ['Creator Store', '24 themes; three layouts; external links', 'Check current product scope'],
      ['Other messaging channels', 'Instagram DM only in the current workspace', 'WhatsApp, Messenger and TikTok advertised'],
      ['AI reply features', 'No AI product features', 'AI capabilities advertised'],
      ['Native checkout and paid bookings', 'Planned', 'Check current integrations'],
    ], sources: [{label:'Manychat official product site',url:'https://manychat.com/'}] },
    faqs: [
      { question: 'Can I import Manychat automations?', answer: 'Voxlae does not currently provide a Manychat importer. Recreate supported rules and messages and test them before replacing an existing setup.' },
      { question: 'What can I build with Voxlae?', answer: 'Create a public Store for your links and recommendations, customize its appearance, and configure supported Instagram DM replies. Native checkout and paid bookings remain planned.' },
    ],
  },
  'linktree-alternative': {
    updatedAt, eyebrow: 'COMPARE YOUR WORKFLOW', title: 'Linktree Alternative for Creator Stores | Voxlae',
    description: 'Compare Voxlae and Linktree for a creator Store and Instagram replies. Both cover overlapping workflows; explore what is built and what remains planned.',
    heading: 'A Linktree alternative for your creator business.',
    answer: 'Your recommendations deserve a home that feels like you. With Voxlae, build a Store, shape its look with 24 themes and three layouts, and manage Instagram DM workflows in the same creator workspace.',
    sections: [
      { heading: 'Make your recommendations feel like yours.', body: 'Build collections around the products and resources your audience actually asks about. Add links, product cards and headings, then arrange them in a layout that fits your content.' },
      { heading: 'Create with room to change your mind.', body: 'Try a new theme, reorder your links or rewrite your bio in a private draft. Your published Store stays as it is until you choose to publish the changes.', points: ['24 themes and three layouts.', 'A shared preview and public Store renderer.', 'Visit and click reports over 7, 30 or 90 days.'] },
      { heading: 'Bring your next conversation into Voxlae.', body: 'Publish your Store, copy its address and use it in a supported Instagram DM reply. Start with your most useful links and test the visitor journey on mobile. '+access },
    ],
    comparison: { competitor:'Linktree', rows: [
      ['Public link-in-bio page', 'Yes, at /s/yourname', 'Yes'],
      ['Instagram auto-replies', 'Supported where enabled', 'Yes, documented by Linktree'],
      ['Appearance', '24 themes and three layouts', 'Customization available; check plan'],
      ['Audience analytics', 'Store browser-session visits and item clicks', 'Analytics advertised'],
      ['Native checkout', 'Planned; cards open external destinations', 'Selling features in supported countries'],
    ], sources:[{label:'Linktree official product site',url:'https://linktr.ee/'},{label:'Linktree Instagram auto-reply documentation',url:'https://linktr.ee/help/articles/9758234-set-up-instagram-auto-reply-linktree'}] },
    faqs:[
      {question:'What should I check before moving to Voxlae?',answer:'Review your existing links, automation rules and selling needs. Voxlae supports external recommendations and eligible Instagram DM workflows; native checkout and paid bookings remain planned.'},
      {question:'Can I preview my Store before sharing it?',answer:'Yes. Save a private draft, check the preview and publish when you are ready. Saving alone does not change the public version of your Store.'},
    ],
  },
  'compare/voxlae-vs-linkdm': {
    updatedAt, eyebrow:'COMPARE YOUR WORKFLOW',title:'Voxlae vs LinkDM: Instagram Creator Tools Compared',
    description:'Compare Voxlae and LinkDM for comment-to-DM automation, creator Stores and workflow fit. Read a dated comparison with links to the official sources.',
    heading:'Voxlae vs LinkDM: your DMs and Store in one workspace.',
    answer:'Give your Instagram conversations somewhere useful to go. Voxlae combines configured comment-to-DM replies with a customizable Store, so your audience can explore the links and recommendations you choose to share.',
    sections: [
      { heading: 'Give every recommendation a home.', body: 'A configured reply gets the conversation moving. Your Voxlae Store gives people a place to browse the links, resources and product picks you want to share.' },
      { heading: 'Build around your content and your style.', body: 'Choose a Store theme and layout, group your picks into collections and publish when ready. Review Store visits and clicks without leaving your creator workspace.', points: ['A customizable public Store.', 'Instagram DM workflows alongside your Store.', 'Drafts, publication controls and click reports.'] },
      { heading: 'Start with one useful journey.', body: 'Choose a post, a supported keyword rule and a helpful reply. Send people to your published Store and check that the destination works before you promote it. '+access },
    ],
    comparison:{competitor:'LinkDM',rows:[
      ['Comment-to-DM', 'Supported where enabled','Advertised'],
      ['Creator Store', 'Built in; external recommendations','Not established by this review'],
      ['Store analytics', 'Browser-session visits and item clicks','DM link-click analytics advertised'],
      ['Message sequences', 'Check supported builder actions','Flow automation advertised'],
      ['Native checkout', 'Planned','Check current product scope'],
    ],sources:[{label:'LinkDM official product and features',url:'https://www.linkdm.com/'}]},
    faqs:[
      {question:'What will I see in Store analytics?',answer:'Review browser-session visits, item clicks, source hostnames and device categories over 7, 30 or 90 days. These reports show interest in your links rather than verified purchases.'},
      {question:'Does Voxlae import LinkDM workflows?',answer:'There is no LinkDM importer. Review your targets, matching rules and reply content, then recreate supported workflows and test them.'},
    ],
  },
  'guides/instagram-comment-to-dm': {
    updatedAt,eyebrow:'CREATOR GUIDE',title:'How to Plan an Instagram Comment-to-DM Workflow | Voxlae',
    description:'Plan your keyword, destination and reply, then configure and test a supported Instagram automation. A practical creator guide without unlimited-DM promises.',
    heading:'From a comment keyword to a useful link.',
    answer:'A comment-to-DM workflow needs four things: a supported Instagram account, an eligible post or reel, a matching comment rule and a useful reply. Plan the destination first, then configure and test the workflow before promising it to your audience.',
    sections:[
      {heading:'1. Publish the destination first',body:'Prepare the resource or collection you want to send. For a Voxlae Store, save your draft, check the mobile preview and publish. Open the public link as a visitor to make sure it shows the content you intended.'},
      {heading:'2. Pick a keyword your audience can remember',body:'Choose a word that matches the content, such as PICKS for a collection or GUIDE for a resource. A short caption like “Comment PICKS and I’ll DM you the collection” tells people what to expect.'},
      {heading:'3. Configure the supported trigger and reply',body:'Connect the supported Instagram account, open Instagram DM in your workspace and select the post or reel target offered by the builder. Choose the keyword matching mode and write the reply. '+access},
      {heading:'4. Test before you announce it',body:'Test the matching rule and destination with an eligible account. Check that the published page opens correctly. If delivery fails, check connection permissions and automation status before repeating the test.'},
      {heading:'5. Read the right metrics',body:'Use Store visits and item clicks to understand interest in your recommendations. A visit is a browser session, and a click is not a verified purchase. Platform limits and browser privacy controls can affect the numbers.'},
    ],
    faqs:[
      {question:'Does writing “comment LINK” enable the automation?',answer:'No. The caption describes the workflow. You must separately configure and enable a supported automation and test it.'},
      {question:'Can I send unlimited messages?',answer:'No unlimited delivery is promised. Instagram permissions, eligibility and messaging limits still apply.'},
    ],
  },
};
