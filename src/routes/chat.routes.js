// src/routes/chat.routes.js

const express  = require("express");
const protect  = require("../middleware/auth.middleware");   // ← fixed
const { profile: Profile, chat: Chat } = require("../models/user.model"); // ← fixed
const { DeleteObjectCommand } = require("@aws-sdk/client-s3");
const s3       = require("../config/s3");                   // ← added for S3 cleanup

const { chat } = require("../controllers/chat.controller"); // ← fixed

const router = express.Router();

router.get('/chat/:id', protect, chat);

router.delete('/chat/message/:msgId', protect, async (req, res) => {
    try {
        const msg = await Chat.findById(req.params.msgId);
        if (!msg) return res.status(404).json({ error: 'Not found' });

        const user = await Profile.findOne({ email: req.user.email });
        if (msg.sender !== user.name)
            return res.status(403).json({ error: 'Forbidden' });

        // ── Delete S3 object if message has a file ──────────────────
        if (msg.fileUrl) {
            try {
                const key = new URL(msg.fileUrl).pathname.slice(1);
                await s3.send(new DeleteObjectCommand({
                    Bucket: process.env.AWS_BUCKET_NAME,
                    Key:    key
                }));
            } catch (s3Err) {
                console.error('[S3 delete]', s3Err.message);
                // Non-fatal — still soft-delete in DB
            }
        }

        msg.deleted = true;
        await msg.save();

        req.app.get('io').to(msg.roomId).emit('message-deleted', {
            msgId: msg._id.toString()
        });

        res.json({ success: true });
    } catch (err) {
        console.error('Delete message error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;