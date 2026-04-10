const KEY = 'mikegpt_conversations';
const MAX_CONVERSATIONS = 50;

export function loadConversations() {
  try {
    const data = localStorage.getItem(KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveConversations(conversations) {
  try {
    localStorage.setItem(KEY, JSON.stringify(conversations.slice(0, MAX_CONVERSATIONS)));
  } catch {
    // localStorage full — keep only the 10 most recent
    try {
      localStorage.setItem(KEY, JSON.stringify(conversations.slice(0, 10)));
    } catch {
      // give up silently
    }
  }
}
