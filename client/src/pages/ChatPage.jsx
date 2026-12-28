import { useEffect, useRef, useState } from 'react';
import { getMessages } from '../api/chat';

export default function ChatPage({ conversationId }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const socketRef = useRef(null);



   useEffect(() => {
    if (!conversationId) return;

    getMessages(conversationId)
      .then(setMessages)
      .catch((error) => console.error(error));


      


        const socket = new WebSocket('ws://localhost:3000');
        socketRef.current = socket;



    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === 'chat:received') {
        setMessages((current) => [...current, data.message]);
      }
    };

      return () => {
      socket.close();
      socketRef.current = null;
       };
       }, [conversationId]);



  function sendMessage(event) {

      event.preventDefault();

    if (!text.trim() || socketRef.current?.readyState !== WebSocket.OPEN) {
      return;
    }

    socketRef.current.send(JSON.stringify({
      type: 'chat:send',
      conversationId,
      message: text.trim(),
    }));

    setText('');
  }

  return (
    <section>
      <h2>Chat</h2>

      <div>
        {messages.map((message) => (
          <p key={message.id}>
            {message.content}
          </p>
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