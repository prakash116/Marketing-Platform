/** User-facing strings for the messages screens (`/creator/messages`, `/business/messages`). */
export const chatCopy = {
  title: "Messages",
  filtersLabel: "Show conversations",
  filters: { all: "All", unread: "Unread" },
  noConversations: "No conversations yet.",
  noConversationsHint: "Apply to a job or accept an invite to start chatting with a business.",
  noConversationsHintBusiness:
    "Invite a creator to a job or send an offer, then message them from their card or contract.",
  noUnread: "You're all caught up.",
  noUnreadHint: "Conversations with new messages show up here.",
  selectConversation: "Select a conversation",
  selectConversationHint: "Pick a conversation from the list to see the messages.",
  noMessagesYet: "No messages yet — say hello.",
  loadEarlier: "Load earlier messages",
  typingSuffix: "is typing…",
  composePlaceholder: "Write a message…",
  send: "Send",
  sendError: "Couldn't send that message. Try again.",
  backToList: "Back to conversations",
  viewProfile: "View profile",
  viewProfileOf: (name: string) => `View ${name}'s public profile`,
  aboutJob: (title: string) => `About: ${title}`,
  kind: { creator: "Creator", business: "Business" },
};

/** The Message button used across business and creator screens. */
export const messageButtonCopy = {
  label: "Message",
  labelFor: (name: string) => `Message ${name}`,
  locked: "Send an invite or offer first",
  failed: "Couldn't open the chat. Try again.",
};
