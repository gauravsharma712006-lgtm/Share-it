import { useEffect, useState } from 'react';
import LoginPage from './pages/LoginPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import VerifyEmailPage from './pages/VerifyEmailPage.jsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import ResetPasswordPage from './pages/ResetPasswordPage.jsx';
import ChatPage from './pages/ChatPage.jsx';
import { createDirectConversation } from './api/chat.js';
import { loginUser, logoutUser, registerUser, verifyEmail, requestPasswordReset, resetPassword } from './api/auth.js';

import {
    getFriendRequests,
    getFriends,
    acceptFriendRequest,
    declineFriendRequest,
    sendFriendRequest,
    getSentFriendRequests
    , removeFriend
} from './api/friends.js';

import DashboardPage from './pages/DashboardPage.jsx';

function App() {
    const [message, setMessage] = useState('');
    const [activePage, setActivePage] = useState('dashboard');
    const [sendingReset, setSendingReset] = useState(false);
    const [sentRequests, setSentRequests] = useState([]);

    const [user, setUser] = useState(null);

    const [page, setPage] = useState('login');

    const [friends, setFriends] = useState([]);
    const [requests, setRequests] = useState([]);
    const [conversationId, setConversationId] = useState(null);

    function switchPage(nextPage) {
        setMessage('');
        setPage(nextPage);
    }







    useEffect(() => {
        async function restoreSession() {
            try {
                const response = await fetch('/home/me');
                if (response.ok) {
                    const sessionUser = await response.json();
                    setUser(sessionUser);
                    await loadDashboard();
                }
            } catch {
                setMessage('Could not check your session.');
            }
        }

        restoreSession();
    }, []);

    // har bar chalega to check if user is already logged in


    async function handleSendRequest(event) {
        event.preventDefault();

        const form = event.currentTarget;
        const receiverId = new FormData(form).get('receiverId');

        try {
            const data = await sendFriendRequest(receiverId);
            form.reset();
            setMessage(data.message);
            await loadDashboard();
        } catch (error) {
            setMessage(error.message);
        }
    }
    // Send Req





    function toggleAuthPage() {
        console.log('Switching page from:', page);
        switchPage(page === 'signup' ? 'login' : 'signup');
    }

    async function handleSubmit(event) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);

        try {
            const loggedInUser = await loginUser({
                email: form.get('email'),
                password: form.get('password')
            });

            setUser(loggedInUser);
            await loadDashboard();
            setMessage('You are logged in.');
        } catch (error) {
            setMessage(error.message);
        }
    }

    // Handles submit for login , login user function use krke log in krta hai user ko 










    async function handleLogout() {
        try {
            await logoutUser();
            setUser(null);
            setMessage('You are logged out.');
        } catch {
            setMessage('Could not log out. Try again.');
        }
    }
    // Logout handler 





    async function handleSignup(event) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);

        try {
            const data = await registerUser({
                username: form.get('username'),
                email: form.get('email'),
                password: form.get('password'),
            });

            setMessage(data.message ?? 'Check your email to verify your account.');
        } catch (error) {
            setMessage(error.message);
        }
    }
    //Signup handler 






    async function handleVerify() {
        const token = new URLSearchParams(window.location.search).get('token');

        if (!token) {
            setMessage('This verification link is missing its token.');
            return;
        }

        try {
            const data = await verifyEmail(token);
            setMessage(data.message);
        } catch (error) {
            setMessage(error.message);
        }
    }
    //Handles verification of token







    async function handleForgotPassword(event) {
        event.preventDefault();
        const email = new FormData(event.currentTarget).get('email');
        if (sendingReset) return;

        setSendingReset(true);
        setMessage('Sending reset link…');
        try {
            const data = await requestPasswordReset(email);
            setMessage(data.message ?? 'Check your email for a reset link.');
        } catch (error) {
            setMessage(error.name === 'TimeoutError'
                ? 'The request timed out. Check your inbox before trying again.'
                : error.message);
        } finally {
            setSendingReset(false);
        }
    }
    //Handles Password reset 







    async function handleResetPassword(event) {
        event.preventDefault();
        const form = event.currentTarget;
        const token = new URLSearchParams(window.location.search).get('token');

        if (!token) {
            setMessage('This reset link is missing its token.');
            return;
        }

        try {
            const data = await resetPassword(token, new FormData(form).get('newPassword'));
            form.reset();
            setMessage(data.message ?? 'Password reset successfully.');
        } catch (error) {
            setMessage(error.message);
        }
    }

    // Handles reset passwod

    async function loadDashboard() {
        try {
            const [requestData, friendData, sentRequestData] = await Promise.all([
                getFriendRequests(),
                getFriends(),
                getSentFriendRequests(),
            ]);

            setRequests(requestData);
            setFriends(friendData);
            setSentRequests(sentRequestData);
        } catch (error) {
            setMessage(error.message);
        }
    }
    // HANDLES DASHBOARD



    async function handleOpenChat(friendId) {
        try {
            const conversation = await createDirectConversation(friendId);
            setConversationId(conversation.id);
        } catch (error) {
            setMessage(error.message);
        }
    }





    if (window.location.pathname === '/change-password') {
        return <ResetPasswordPage onSubmit={handleResetPassword} message={message} />;
    } // check window location for reset password 


    if (window.location.pathname === '/confirm-email') {
        return <VerifyEmailPage onVerify={handleVerify} message={message} />
    }   // Check window location for confirm email 





  if (user) {
  if (activePage === 'chat' && conversationId) {
    return (
      <ChatPage
        conversationId={conversationId}
        onBack={() => setActivePage('dashboard')}
      />
    );
  }

  return (
    <DashboardPage
      user={user}
      friends={friends}
      requests={requests}
      sentRequests={sentRequests}
      onOpenChat={async (friendId) => {
        try {
          const conversation = await createDirectConversation(friendId);
          setConversationId(conversation.id);
          setActivePage('chat');
        } catch (error) {
          setMessage(error.message);
        }
      }}
      onAccept={async (id) => {
        await acceptFriendRequest(id);
        await loadDashboard();
      }}
      onDecline={async (id) => {
        await declineFriendRequest(id);
        await loadDashboard();
      }}
      onSendRequest={handleSendRequest}
      onLogout={handleLogout}
      onRemoveFriend={async (friendId) => {
        await removeFriend(friendId);
        await loadDashboard();
      }}
    />
  );
}




    if (page === 'forgot-password') {
        return <ForgotPasswordPage sending={sendingReset} onSubmit={handleForgotPassword} message={message} onBack={() => switchPage('login')} />;
    }
    // handles forget password page 


    return (
        <>
            {page === 'signup' ? (
                <SignupPage onSubmit={handleSignup} message={message} />
            ) : (
                <LoginPage onSubmit={handleSubmit} message={message} onForgotPassword={() => switchPage('forgot-password')} />
            )}

            {/* Handles both login and signup with their respective submit handlers */}

            <button type="button" onClick={toggleAuthPage}>
                {page === 'signup' ? 'Back to login' : 'Create an account'}
            </button>
        </>
    );
}

export default App;
