const { Server } = require("socket.io");
const models = require("../models/user.model");
const { moderateMessage } = require("./aiFeatures");
const jwt = require("jsonwebtoken");

module.exports = function initSocket(server, app) {
    const io = new Server(server, {
        cors: { origin: "*", methods: ["GET", "POST"] }
    });

    io.use((socket, next) => {
        try {
            const token = socket.handshake.auth.token;
            if (!token) return next(new Error("Unauthorized"));
            socket.user = jwt.verify(token, process.env.JWT_SECRET);
            next();
        } catch {
            next(new Error("Unauthorized"));
        }
    });

    app.set("io", io);

    const onlineUsers = new Set();
    function userCameOnline(username) { onlineUsers.add(username); }
    function userWentOffline(username) { onlineUsers.delete(username); }
    function isOnline(username) { return onlineUsers.has(username); }
    function getOnlineUsers() { return [...onlineUsers]; }

    const pendingCalls = new Map();

    io.on("connection", async (socket) => {
        const username = socket.user.name;
        console.log("SOCKET CONNECTED", username, socket.id);

        // Every socket joins the user's personal name room (for presence + notifications)
        socket.join(username);
        socket.data.username = username;

        // If this is a call page socket, it registers itself in a dedicated call room
        // so signaling events don't hit chat page sockets for the same user.
        // The call page sends { isCallPage: true } in handshake.auth.
        const isCallPage = socket.handshake.auth.isCallPage === true;
        if (isCallPage) {
            const callRoom = `call:${username}`;
            socket.join(callRoom);
            console.log(`[socket] ${username} joined call room ${callRoom}`);
        }

        userCameOnline(username);
        io.emit("user-online", { username });
        socket.emit("online-users-list", { users: getOnlineUsers() });

        socket.on("check-status", ({ username: target }) => {
            socket.emit("user-status", { username: target, online: isOnline(target) });
        });

        socket.on("join-room", async (roomId) => {
            console.log("[JOIN]", username, roomId);
            try {
                const user = await models.profile.findOne({
                    name: username, "friends.id": roomId
                });
                if (!user) { socket.emit("room-error", { message: "Unauthorized room" }); return; }
                socket.join(roomId);
                socket.emit("room-joined", { roomId });
            } catch (err) {
                console.error("[join-room] error:", err);
                socket.emit("room-error", { message: "Server error joining room" });
            }
        });

        socket.on("send-message", async ({ roomId, message }) => {
            if (!message || !message.trim()) return;
            const sender = username;
            try {
                const modResult = await moderateMessage(message);
                if (modResult.blocked) {
                    socket.emit("message-blocked", { reason: modResult.reason, suggestion: modResult.suggestion });
                    return;
                }
                const saved = await models.chat.create({ roomId, sender, message });
                io.to(roomId).emit("receive-message", {
                    msgId: saved._id.toString(), sender, message, createdAt: saved.createdAt
                });
                const recipient = await models.profile.findOne(
                    { "friends.id": roomId, name: { $ne: sender } }, { name: 1, fcmToken: 1 }
                );
                if (recipient) {
                    const preview = message.length > 55 ? message.slice(0, 55) + "…" : message;
                    io.to(recipient.name).emit("message-notification", {
                        sender, preview, roomId, createdAt: saved.createdAt
                    });

                    // Send FCM notification for messages when recipient is offline/background
                    try {
                        const admin = require("../config/firebase");
                        if (recipient.fcmToken) {
                            await admin.messaging().send({
                                token: recipient.fcmToken,
                                data: {
                                    type: "new_message",
                                    sender: sender ? sender.toString() : "",
                                    preview: preview ? preview.toString() : "",
                                    roomId: roomId ? roomId.toString() : "",
                                },
                                android: {
                                    priority: "high",
                                    // 24h ttl for messages — still relevant if delivered late
                                    ttl: 86400000,
                                    directBootOk: true,
                                }
                            });
                            console.log("[FCM Message] push sent to:", recipient.name);
                        }
                    } catch (fcmErr) {
                        console.warn("[FCM Message] push failed:", fcmErr.message);
                    }
                }
            } catch (err) {
                console.error("[send-message] error:", err);
                socket.emit("message-error", { message: "Message could not be saved." });
            }
        });

        socket.on("typing", ({ roomId }) => socket.to(roomId).emit("user-typing", { sender: username }));
        socket.on("stop-typing", ({ roomId }) => socket.to(roomId).emit("user-stop-typing"));

        // ── WebRTC signaling ──────────────────────────────────────────────────
        // STEP 1: Caller notifies callee that a call is coming (before offer is ready)
        socket.on("call-intent", async ({ to, callType, roomId }) => {
            console.log("[call-intent]", username, "→", to, callType, roomId);
            pendingCalls.set(to, { from: username, callType, roomId });

            // Notify all of the callee's sockets (chat page shows the ring UI)
            io.to(to).emit("call-intent", { from: username, callType, roomId });

            // FCM push for background/killed app
            try {
                const admin = require("../config/firebase");
                const callee = await models.profile.findOne({ name: to }).select("fcmToken");
                if (callee?.fcmToken) {
                    await admin.messaging().send({
                        token: callee.fcmToken,
                        data: {
                            type: "incoming_call",
                            from: username ? username.toString() : "",
                            callType: callType ? callType.toString() : "video",
                            roomId: roomId ? roomId.toString() : ""
                        },
                        android: {
                            priority: "high",
                            // ttl=0: deliver immediately or drop — stale call notifications are useless
                            ttl: 0,
                            directBootOk: true,
                        },
                    });
                    console.log("[FCM Call] push sent to:", to);
                }
            } catch (fcmErr) {
                console.warn("[FCM] push failed:", fcmErr.message);
            }
        });

        // STEP 2: Callee's call page is open and ready — signal the caller to create the offer
        // Route reply ONLY to the caller's call-page socket, not their chat page.
        socket.on("callee-ready", ({ to }) => {
            console.log("[callee-ready]", username, "→", to);
            // Prefer the caller's dedicated call room; fall back to name room
            const callerCallRoom = `call:${to}`;
            const callerCallSockets = io.sockets.adapter.rooms.get(callerCallRoom);
            if (callerCallSockets && callerCallSockets.size > 0) {
                io.to(callerCallRoom).emit("callee-ready");
            } else {
                // Fallback: emit to all of caller's sockets (chat page ignores it)
                io.to(to).emit("callee-ready");
            }
        });

        // STEP 3: Caller has an offer — send it ONLY to callee's call-page socket
        // Removed the 1-second setTimeout: callee-ready already confirms the page is loaded
        socket.on("call-user", ({ to, offer, callType }) => {
            console.log("[call-user]", username, "→", to, "type:", callType);
            const calleeCallRoom = `call:${to}`;
            const calleeCallSockets = io.sockets.adapter.rooms.get(calleeCallRoom);
            if (calleeCallSockets && calleeCallSockets.size > 0) {
                console.log("[call-user] routing via call room", calleeCallRoom);
                io.to(calleeCallRoom).emit("incoming-call", { from: username, offer, callType });
            } else {
                // Fallback: all callee sockets; call page handles it, chat page ignores it
                console.log("[call-user] fallback → name room", to);
                io.to(to).emit("incoming-call", { from: username, offer, callType });
            }
        });

        // STEP 4: Callee accepted — send answer ONLY to caller's call-page socket
        socket.on("call-accepted", ({ to, answer }) => {
            console.log("[call-accepted]", username, "→", to);
            if (socket.data.username) pendingCalls.delete(socket.data.username);
            const callerCallRoom = `call:${to}`;
            const callerCallSockets = io.sockets.adapter.rooms.get(callerCallRoom);
            if (callerCallSockets && callerCallSockets.size > 0) {
                io.to(callerCallRoom).emit("call-accepted", { answer });
            } else {
                io.to(to).emit("call-accepted", { answer });
            }
        });

        socket.on("ice-candidate", ({ to, candidate }) => {
            // ICE must reach the specific call-page socket; try call room first
            const targetCallRoom = `call:${to}`;
            const targetSockets = io.sockets.adapter.rooms.get(targetCallRoom);
            if (targetSockets && targetSockets.size > 0) {
                io.to(targetCallRoom).emit("ice-candidate", { candidate });
            } else {
                io.to(to).emit("ice-candidate", { candidate });
            }
        });

        socket.on("call-rejected", ({ to }) => {
            console.log("[call-rejected]", username, "→", to);
            if (socket.data.username) pendingCalls.delete(socket.data.username);
            // Notify all of caller's sockets so the call page and chat page both dismiss
            io.to(to).emit("call-rejected");
        });

        socket.on("call-ended", ({ to }) => {
            console.log("[call-ended]", username, "→", to);
            io.to(to).emit("call-ended");
        });

        socket.on("disconnect", () => {
            const sockets = io.sockets.adapter.rooms.get(username);
            if (!sockets || sockets.size === 0) {
                userWentOffline(username);
                io.emit("user-offline", { username });
            }
        });
    });
};