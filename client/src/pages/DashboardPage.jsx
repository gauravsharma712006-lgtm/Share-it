export default function DashboardPage({
  user,
  friends,
  requests,
  sentRequests,
  onAccept,
  onDecline,
  onSendRequest,
  onOpenChat,
  onLogout,
  onRemoveFriend,
}) {
  return (
    <main className="dashboard">
      <h1>ShareIt Dashboard</h1>
      <p>Signed in as {user.email}</p>


      <form onSubmit={onSendRequest}>
        <label>
          Receiver user ID
          <input name="receiverId" required />
        </label>

        <button type="submit">Send friend request</button>
      </form>

      <h2>Friend requests</h2>

      {requests.length === 0 ? (
        <p>No pending requests.</p>
      ) : (
        requests.map((request) => (
          <article key={request.id}>
            <p>{request.sender_username} sent you a request.</p>

            <button type="button" onClick={() => onAccept(request.id)}>
              Accept
            </button>

            <button type="button" onClick={() => onDecline(request.id)}>
              Decline
            </button>

           
          </article>
        ))
      )}

     <h2>Friends</h2>

{friends.length === 0 ? (
  <p>No friends yet.</p>
) : (
  friends.map((friend) => (
    <p key={friend.friendship_id}>
      {friend.friend_username}

      <button
        type="button"
        onClick={() => onOpenChat(friend.friend_id)}
      >
        Open chat
      </button>

      <button
        type="button"
        onClick={() => onRemoveFriend(friend.friend_id)}
      >
        Remove
      </button>
    </p>
  ))
)}

        < h2 > Outgoing requests</h2>

      {
    sentRequests.length === 0 ? (
      <p>No outgoing requests.</p>
    ) : (
    sentRequests.map((request) => (
      <p key={request.id}>
        Request sent to {request.receiver_username}
      </p>
    ))
  )
  }


  <button type="button" onClick={onLogout}>
    Log out
  </button>


    </main >
  );
}
