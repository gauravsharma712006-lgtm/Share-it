const { WebSocketServer } = require('ws');

const pool = require('../config/db');
const jwt = require('jsonwebtoken');




const connectedUsers = new Map();
const allSockets = new Set();



function getCookie(request, name) {
    const cookieHeader = request.headers.cookie || '';

    const cookie = cookieHeader
        .split(';')
        .map((item) => item.trim())
        .find((item) => item.startsWith(`${name}=`));

    return cookie ? decodeURIComponent(cookie.split('=').slice(1).join('=')) : null;
}  // get cookie form the data 




function broadcastPresence(email, status) {
    const message = JSON.stringify({
        type: 'presence:update',
        email,
        status,
    });

    for (const socket of allSockets) {
        if (socket.readyState === 1) {
            socket.send(message);
        }
    }
}

function attachWebSocketServer(httpServer) {

    const wss = new WebSocketServer({ server: httpServer });

    wss.on('connection', (socket, request) => {
        const token = getCookie(request, 'token');

        if (!token) {
            socket.close(1008, 'Authentication required');
            return;
        }


        let email;

        try {

            const user = jwt.verify(token, process.env.JWT_SECRET);
            allSockets.add(socket);

            socket.user = user;

            console.log('Authenticated WebSocket user:', user.email);


            email = user.email;

            if (!connectedUsers.has(email)) {
                connectedUsers.set(email, new Set());
            }

            connectedUsers.get(email).add(socket);

            socket.send(JSON.stringify({
                type: 'connected',
                message: 'WebSocket connection established',
                user: {
                    email: user.email,
                },

            }));





        } catch (error) {
            console.error('WebSocket authentication failed:', error.message);
            socket.close(1008, 'Invalid authentication token');
            return;
        }

        socket.on('message', async (rawMessage) => {
            try {
                const data = JSON.parse(rawMessage.toString());

                if (data.type === 'chat:send') {
                    if (!data.message || !data.message.trim()) {
                        socket.send(JSON.stringify({
                            type: 'error',
                            message: 'Message cannot be empty',
                        }));
                        return;
                    }

                    const userResult = await pool.query(
                        'SELECT id FROM users WHERE email = $1',
                        [socket.user.email]
                    );

                    if (userResult.rows.length === 0) {
                        socket.send(JSON.stringify({
                            type: 'error',
                            message: 'Sender account not found',
                        }));
                        return;
                    }

                    const senderId = userResult.rows[0].id;

                    const membershipResult = await pool.query(
                        `SELECT 1
                         FROM conversation_members
                         WHERE conversation_id = $1
                           AND user_id = $2`,
                        [data.conversationId, senderId]
                    );

                    if (membershipResult.rows.length === 0) {
                        socket.send(JSON.stringify({
                            type: 'error',
                            message: 'You are not a member of this conversation',
                        }));
                        return;
                    }



                    const messageResult = await pool.query(
                        `INSERT INTO messages (sender_id, conversation_id, content)
                        VALUES ($1, $2, $3)
                        RETURNING id, sender_id, conversation_id, content, created_at`,
                        [
                            senderId,
                            data.conversationId,
                            data.message.trim(),
                        ]
                    );

                    const membersResult = await pool.query(
                        `SELECT u.email
                     FROM conversation_members cm
                     JOIN users u ON u.id = cm.user_id
                     WHERE cm.conversation_id = $1`,
                        [data.conversationId]
                    );


                    const outgoingMessage = JSON.stringify({
                        type: 'chat:received',
                        message: messageResult.rows[0],
                    });

                    for (const member of membersResult.rows) {
                        const memberSockets = connectedUsers.get(member.email);

                        if (!memberSockets) continue;

                        for (const memberSocket of memberSockets) {
                            memberSocket.send(outgoingMessage);
                        }
                    }

                    socket.send(JSON.stringify({
                        type: 'chat:received',
                        message: messageResult.rows[0],
                    }));
                }
            } catch {
                socket.send(JSON.stringify({
                    type: 'error',
                    message: 'Message must be valid JSON',
                }));
            }
        });

        socket.on('close', () => {
            const userSockets = connectedUsers.get(email);

            allSockets.delete(socket);
            broadcastPresence(email, 'offline');

            if (userSockets) {
                userSockets.delete(socket);

                if (userSockets.size === 0) {
                    connectedUsers.delete(email);
                }
            }

            console.log('WebSocket user disconnected:', email);
        });
    });
    

    return wss;
}

module.exports = attachWebSocketServer;
