/** Links for WhatsApp actions that carry no personal details. Kept apart from lib/whatsapp so headers and buttons stay light. */
export const TOPICS = ["chat", "book", "contact"] as const;
export type Topic = (typeof TOPICS)[number];
export const whatsappHref = (q: { topic: Topic } | { look: string }) => `/api/whatsapp?${"topic" in q ? `topic=${q.topic}` : `look=${encodeURIComponent(q.look)}`}`;
