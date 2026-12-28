export async function getMessages(conversationId) {
  const response = await fetch(
    `/home/conversations/${conversationId}/messages`,
    {
      credentials: 'include',
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Could not load messages');
  }

  return data;
}


export async function createDirectConversation(friendId) {
  const response = await fetch('/home/conversations/direct', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({ friendId }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Could not create conversation');
  }

  return data;
}