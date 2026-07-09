/**
 * src/routes/ai.routes.js
 *
 * POST /ai/smart-replies/:roomId   → 3 suggested reply strings
 * POST /ai/summarize/:roomId       → short chat TL;DR
 */

const express    = require("express");
const router     = express.Router();
const protect    = require("../middleware/auth.middleware");
const { profile: Profile, chat: Chat } = require("../models/user.model");
const { getSmartReplies, summarizeChat } = require("../utils/aiFeatures");

// ── Smart replies ────────────────────────────────────────────────────────────
router.get("/ai/smart-replies/:roomId", protect, async (req, res) => {
    try {
        const { roomId } = req.params;

        // Verify this user is a participant in the room
        const user = await Profile.findOne({ email: req.user.email });
        const isMember = user.friends.some(f => f.id === roomId);
        if (!isMember) return res.status(403).json({ error: "Forbidden" });

        // Fetch last 10 non-deleted text messages
        const messages = await Chat.find(
            { roomId, deleted: false, message: { $ne: "" } },
            { sender: 1, message: 1, _id: 0 }
        ).sort({ createdAt: -1 }).limit(10).lean();

        const replies = await getSmartReplies(messages.reverse(), user.name);
        res.json({ replies });
    } catch (err) {
        console.error("[AI smart-replies]", err);
        res.status(500).json({ error: "AI unavailable" });
    }
});

// ── Chat summary ─────────────────────────────────────────────────────────────
router.get("/ai/summarize/:roomId", protect, async (req, res) => {
    try {
        const { roomId } = req.params;

        const user = await Profile.findOne({ email: req.user.email });
        const isMember = user.friends.some(f => f.id === roomId);
        if (!isMember) return res.status(403).json({ error: "Forbidden" });

        const messages = await Chat.find(
            { roomId, deleted: false },
            { sender: 1, message: 1, _id: 0 }
        ).sort({ createdAt: 1 }).limit(40).lean();

        const summary = await summarizeChat(messages);
        res.json({ summary });
    } catch (err) {
        console.error("[AI summarize]", err);
        res.status(500).json({ error: "AI unavailable" });
    }
});

module.exports = router;