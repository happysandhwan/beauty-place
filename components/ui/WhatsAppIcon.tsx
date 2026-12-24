/** Line icon in the same weight as the site's lucide icons: a chat bubble with a handset, read as WhatsApp. */
export function WhatsAppIcon({ size = 18, strokeWidth = 1.6, className = "" }: { size?: number; strokeWidth?: number; className?: string }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M3.5 20.5l1.3-4.1A8.6 8.6 0 1 1 8 19.5z" />
      <path d="M9.2 8.3c.2-.4.5-.5.8-.5h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .5-.1.6l-.5.6c-.1.1-.1.3 0 .5.6 1.1 1.5 2 2.6 2.6.2.1.4.1.5 0l.6-.5c.2-.2.4-.2.6-.1l1.6.7c.3.1.4.3.4.5v.5c0 .3-.1.6-.5.8-.6.4-1.4.6-2.2.4-2.4-.6-4.3-2.5-4.9-4.9-.2-.8 0-1.6.4-2.2z" />
    </svg>
  );
}
