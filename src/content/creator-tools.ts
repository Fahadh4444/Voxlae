export const CREATOR_TOOLS = [
  { slug: 'comment-keyword-generator', title: 'Comment-to-DM caption builder', heading: 'The right words.\nThe next conversation.', description: 'Turn “comment for the link” into a caption that sounds like you.', icon: 'message', accent: 'peach', action: 'Write a caption', detail: 'Choose a keyword · Pick your style · Copy your caption' },
  { slug: 'engagement-rate-calculator', title: 'Engagement rate calculator', heading: 'Know the numbers\nbehind your next move.', description: 'See how the likes and comments on a post compare with your audience size.', icon: 'chart', accent: 'mint', action: 'Calculate engagement', detail: 'Enter your counts · See your rate · Understand the formula' },
] as const;

export type CreatorToolSlug = typeof CREATOR_TOOLS[number]['slug'];

/** Free with any account: no plan, and still available after a trial ends. */
export const FREE_TOOLS = [
  { slug: 'changeable-links', title: 'Changeable links', heading: 'One link.\nGo anywhere, anytime.', description: 'A short link you can point somewhere new whenever you like. Made for QR codes on things you print.', icon: 'link', accent: 'sage', action: 'Make a link' },
] as const;
