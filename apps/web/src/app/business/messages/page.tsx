import { MessagesScreen } from "@/components/chat/messages-screen";

/** /business/messages: the same inbox as creators, from the business side. */
export default function BusinessMessagesPage() {
  return <MessagesScreen side="business" />;
}
