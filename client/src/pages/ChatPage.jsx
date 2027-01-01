import { useEffect, useRef, useState } from 'react';
import { getMessages } from '../api/chat';

export default function ChatPage({ conversationId, onBack }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const socketRef = useRef(null);
  const reconnectTimer = useRef(null);
  const shouldReconnect = useRef(true);

  useEffect(() => {
    if (!conversationId) return undefined;

    shouldReconnect.current = true;

    getMessages(conversationId)
      .then(setMessages)
      .catch((error) => console.error('Could not load messages:', error));

    function connectSocket() {
      const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
      const socket = new WebSocket(`${protocol}://${window.location.host}`);
      socketRef.current = socket;

      socket.onopen = () => console.log('WebSocket connected');

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.type === 'chat:received') {
            setMessages((current) => {
              const alreadyExists = current.some(
                (message) => message.id === data.message.id
              );

              return alreadyExists ? current : [...current, data.message];
            });
          }
        } catch (error) {
          console.error('Invalid WebSocket message:', error);
        }
      };

      socket.onclose = () => {
        if (shouldReconnect.current) {
          reconnectTimer.current = setTimeout(connectSocket, 2000);
        }
      };

      socket.onerror = () => socket.close();
    }

    connectSocket();

    return () => {
      shouldReconnect.current = false;
      clearTimeout(reconnectTimer.current);
      socketRef.current?.close();
      socketRef.current = null;
    };
  }, [conversationId]);

  function sendMessage(event) {
    event.preventDefault();
    const message = text.trim();

    if (!message || socketRef.current?.readyState !== WebSocket.OPEN) return;

    socketRef.current.send(JSON.stringify({
      type: 'chat:send',
      conversationId,
      message,
    }));

    setText('');
  }

  return (
    <section>
      <button type="button" onClick={onBack}>Back to dashboard</button>
      <h2>Chat</h2>

      <div>
        {messages.map((message) => (
          <p key={message.id}>{message.content}</p>
        ))}
      </div>

      <form onSubmit={sendMessage}>
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Write a message"
        />
        <button type="submit">Send</button>
      </form>
    </section>
  );
  
}
