const express = require('express')
const jwt = require('jsonwebtoken')
const router = express.Router()
const pool = require('../config/db')






router.get('/me', async (req, res) => {
    const token = req.cookies.token;
    if (!token) {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await pool.query('SELECT email , email_verified_at FROM users WHERE email = $1', [decoded.email]);
        if (!user.rows[0]) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        if (!user.rows[0].email_verified_at) {
            return res.status(403).json({ error: 'Email not verified' });
        }
        res.status(200).json({ email: user.rows[0].email });
    } catch (error) {
        return res.status(401).json({ error: 'Unauthorized' });
    }

})






router.post('/friend-requests', async (req, res) => {
    const { receiverId } = req.body ?? {};

    if (!receiverId) {
        return res.status(400).json({ error: 'receiverId is required' });
    }

    const token = req.cookies.token;

    if (!token) {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    let client;

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await pool.query(
            `SELECT id, email_verified_at
             FROM users
             WHERE email = $1`,
            [decoded.email]
        );

        if (!user.rows[0]) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        if (!user.rows[0].email_verified_at) {
            return res.status(403).json({ error: 'Email not verified' });
        }

        const senderId = user.rows[0].id;

        if (senderId === receiverId) {
            return res.status(400).json({
                error: 'You cannot send a request to yourself'
            });
        }

        const receiver = await pool.query(
            'SELECT id FROM users WHERE id = $1',
            [receiverId]
        );

        if (!receiver.rows[0]) {
            return res.status(404).json({ error: 'Receiver not found' });
        }

        client = await pool.connect();
        await client.query('BEGIN');

        const reverseRequest = await client.query(
            `SELECT id
             FROM friend_requests
             WHERE sender_id = $1
               AND receiver_id = $2
               AND status = 'pending'
             FOR UPDATE`,
            [receiverId, senderId]
        );

        if (reverseRequest.rows.length > 0) {
            const userOneId = senderId < receiverId ? senderId : receiverId;
            const userTwoId = senderId < receiverId ? receiverId : senderId;

            await client.query(
                `INSERT INTO friendships (user_one_id, user_two_id)
                 VALUES ($1, $2)
                 ON CONFLICT DO NOTHING`,
                [userOneId, userTwoId]
            );

            await client.query(
                `DELETE FROM friend_requests
                 WHERE (sender_id = $1 AND receiver_id = $2)
                    OR (sender_id = $2 AND receiver_id = $1)`,
                [senderId, receiverId]
            );

            await client.query('COMMIT');

            return res.status(201).json({
                message: 'You are now friends'
            });
        }

        await client.query(
            `INSERT INTO friend_requests (sender_id, receiver_id)
             VALUES ($1, $2)`,
            [senderId, receiverId]
        );

        await client.query('COMMIT');

        return res.status(201).json({
            message: 'Friend request sent'
        });
    } catch (error) {
        if (client) {
            await client.query('ROLLBACK');
        }

        if (error.code === '23505') {
            return res.status(409).json({
                error: 'Request or friendship already exists'
            });
        }

        console.error('Friend request failed:', error.message);

        return res.status(500).json({
            error: 'Could not process friend request'
        });
    } finally {
        if (client) {
            client.release();
        }
    }
});








router.patch('/friend-requests/:id/decline', async (req, res) => {
    const requestId = req.params.id;
    const token = req.cookies.token;

    if (!token) {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const result = await pool.query(
            `DELETE FROM friend_requests
             WHERE id = $1
               AND receiver_id = (
                   SELECT id FROM users WHERE email = $2
               )
               AND status = 'pending'
             RETURNING id`,
            [requestId, decoded.email]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                error: 'Pending friend request not found'
            });
        }

        return res.json({
            message: 'Friend request declined'
        });
    } catch (error) {
        console.error('Decline request failed:', error.message);
        return res.status(500).json({
            error: 'Could not decline friend request'
        });
    }
});





router.patch('/friend-requests/:id/accept', async (req, res) => {

    const requestId = req.params.id;
    const token = req.cookies.token;

    if (!token) {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    let client;

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        client = await pool.connect();
        await client.query('BEGIN');

        const user = await client.query(
            `SELECT id
         FROM users
         WHERE email = $1`,
            [decoded.email]
        );

        if (user.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const receiverId = user.rows[0].id;

        const request = await client.query(
            `SELECT sender_id, receiver_id
         FROM friend_requests
         WHERE id = $1
           AND receiver_id = $2
           AND status = 'pending'
         FOR UPDATE`,
            [requestId, receiverId]
        );

        if (request.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({
                error: 'Pending friend request not found'
            });
        }

        const { sender_id, receiver_id } = request.rows[0];

        const userOneId = sender_id < receiver_id ? sender_id : receiver_id;
        const userTwoId = sender_id < receiver_id ? receiver_id : sender_id;



        await client.query(
            `INSERT INTO friendships (user_one_id, user_two_id)
             VALUES ($1, $2)
             ON CONFLICT DO NOTHING`,
            [userOneId, userTwoId]
        );

        await client.query(
            `DELETE FROM friend_requests
             WHERE id = $1`,
            [requestId]
        );


        await client.query('COMMIT');
        return res.status(200).json({
            message: 'Friend request accepted'
        });



    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Accept request failed:', error.message);

        return res.status(500).json({
            error: 'Could not accept friend request'
        });
    } finally {
        client.release();
    }



})


router.get('/friend-requests', async (req, res) => {
    const token = req.cookies.token;

    if (!token) {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await pool.query(
            `SELECT id
             FROM users
             WHERE email = $1`,
            [decoded.email]
        );

        if (user.rows.length === 0) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const userId = user.rows[0].id;

        const result = await pool.query(
            `SELECT
      fr.id,
      fr.sender_id,
      fr.receiver_id,
      fr.status,
      fr.created_at,
      sender.username AS sender_username
   FROM friend_requests fr
   JOIN users sender ON sender.id = fr.sender_id
   WHERE fr.receiver_id = $1
     AND fr.status = 'pending'
   ORDER BY fr.created_at DESC`,
            [userId]
        );

        return res.json(result.rows);
    } catch (error) {
        console.error('Could not load friend requests:', error.message);

        return res.status(401).json({
            error: 'Unauthorized'
        });
    }
});




router.get('/friends', async (req, res) => {
    const token = req.cookies.token;

    if (!token) {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const result = await pool.query(
            `SELECT id
             FROM users
             WHERE email = $1`,
            [decoded.email]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const userId = result.rows[0].id;

        const friends = await pool.query(
            `SELECT
                f.id AS friendship_id,
                CASE
                    WHEN f.user_one_id = $1 THEN f.user_two_id
                    ELSE f.user_one_id
                END AS friend_id,
                CASE
                    WHEN f.user_one_id = $1 THEN friend_two.username
                    ELSE friend_one.username
                END AS friend_username
             FROM friendships f
             JOIN users friend_one
                ON friend_one.id = f.user_one_id
             JOIN users friend_two
                ON friend_two.id = f.user_two_id
             WHERE f.user_one_id = $1
                OR f.user_two_id = $1
             ORDER BY friend_username`,
            [userId]
        );

        return res.json(friends.rows);
    } catch (error) {
        console.error('Could not load friends:', error.message);
        return res.status(401).json({ error: 'Unauthorized' });
    }
});






router.get('/friend-requests/sent', async (req, res) => {
    const token = req.cookies.token;

    if (!token) {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await pool.query(
            `SELECT id
             FROM users
             WHERE email = $1`,
            [decoded.email]
        );

        if (user.rows.length === 0) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const userId = user.rows[0].id;

        const result = await pool.query(
            `SELECT
      fr.id,
      fr.receiver_id,
      fr.status,
      fr.created_at,
      receiver.username AS receiver_username
   FROM friend_requests fr
   JOIN users receiver ON receiver.id = fr.receiver_id
   WHERE fr.sender_id = $1
     AND fr.status = 'pending'
   ORDER BY fr.created_at DESC`,
            [userId]
        );

        return res.json(result.rows);
    } catch (error) {
        console.error('Could not load friend requests:', error.message);

        return res.status(401).json({
            error: 'Unauthorized'
        });
    }
});

router.delete('/friends/:friendId', async (req, res) => {
    const token = req.cookies.token;
    const friendId = req.params.friendId;
    if (!token) return res.status(401).json({ error: 'Unauthorized' });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await pool.query(
            'SELECT id FROM users WHERE email = $1',
            [decoded.email]
        );
        if (!user.rows[0]) return res.status(401).json({ error: 'Unauthorized' });

        const result = await pool.query(
            `DELETE FROM friendships
             WHERE (user_one_id = $1 AND user_two_id = $2)
                OR (user_one_id = $2 AND user_two_id = $1)
             RETURNING id`,
            [user.rows[0].id, friendId]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Friendship not found' });
        }
        return res.json({ message: 'Friend removed' });
    } catch (error) {
        console.error('Remove friend failed:', error.message);
        return res.status(500).json({ error: 'Could not remove friend' });
    }
});

router.post('/conversations/direct', async (req, res) => {
    const { friendId } = req.body;
    const token = req.cookies.token;

    if (!token || !friendId) {
        return res.status(400).json({
            error: 'Authentication and friendId are required',
        });
    }

    const client = await pool.connect();

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const currentUserResult = await client.query(
            'SELECT id FROM users WHERE email = $1',
            [decoded.email]
        );


        if (currentUserResult.rows.length === 0) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const currentUserId = currentUserResult.rows[0].id;

        const friendshipResult = await client.query(
            `SELECT id
       FROM friendships
       WHERE (user_one_id = $1 AND user_two_id = $2)
          OR (user_one_id = $2 AND user_two_id = $1)`,
            [currentUserId, friendId]
        );

        if (friendshipResult.rows.length === 0) {
            return res.status(403).json({
                error: 'You can only message friends',
            });
        }



        const existingConversation = await client.query(
            `SELECT c.id, c.type, c.created_at
        FROM conversations c
        JOIN conversation_members cm
          ON cm.conversation_id = c.id
        WHERE c.type = 'direct'
        GROUP BY c.id
        HAVING COUNT(*) = 2
      AND BOOL_OR(cm.user_id = $1)
      AND BOOL_OR(cm.user_id = $2)`,
            [currentUserId, friendId]
        );

        if (existingConversation.rows.length > 0) {
            return res.json(existingConversation.rows[0]);
        }     

        await client.query('BEGIN');

        const conversationResult = await client.query(
            `INSERT INTO conversations (type, created_by)
       VALUES ('direct', $1)
       RETURNING id, type, created_at`,
            [currentUserId]
        );

        const conversation = conversationResult.rows[0];

        await client.query(
            `INSERT INTO conversation_members (conversation_id, user_id)
       VALUES ($1, $2), ($1, $3)`,
            [conversation.id, currentUserId, friendId]
        );

        await client.query('COMMIT');

        return res.status(201).json(conversation);
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Create conversation failed:', error);
        return res.status(500).json({
            error: 'Could not create conversation',
        });
    } finally {
        client.release();
    }
});

router.get('/conversations/:conversationId/messages', async (req, res) => {
    const { conversationId } = req.params;
    const token = req.cookies.token;

    if (!token) {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const userResult = await pool.query(
            'SELECT id FROM users WHERE email = $1',
            [decoded.email]
        );

        if (userResult.rows.length === 0) {
            return res.status(401).json({ error: 'Unauthorized' });
        }




        const userId = userResult.rows[0].id;





        const result = await pool.query(
            `SELECT m.id, m.sender_id, m.content, m.created_at
       FROM messages m
       JOIN conversation_members cm
         ON cm.conversation_id = m.conversation_id
       WHERE m.conversation_id = $1
         AND cm.user_id = $2
       ORDER BY m.created_at ASC`,
            [conversationId, userId]
        );



        return res.json(result.rows);
    } catch (error) {
        console.error('Load messages failed:', error);
        return res.status(500).json({
            error: 'Could not load messages',
        });
    }
});


module.exports = router
