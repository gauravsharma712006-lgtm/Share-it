const express = require("express");
const router  = express.Router();
const protect = require("../../middleware/auth.middleware");
const { profile: Profile, chat: Chat } = require("../../models/user.model");
const { getSmartReplies, summarizeChat } = require("../../utils/aiFeatures");

router.get("/ai/smart-replies/:roomId", protect, async (req, res) => {
  try {
    const { roomId } = req.params;
    const user = await Profile.findById(req.user.id);
    const isMember = user.friends.some(f => f.id === roomId);
    if (!isMember) return res.status(403).json({ success: false, message: "Forbidden" });

    const messages = await Chat.find(
      { roomId, deleted: false, message: { $ne: "" } },
      { sender: 1, message: 1, _id: 0 }
    ).sort({ createdAt: -1 }).limit(10).lean();

    const replies = await getSmartReplies(messages.reverse(), user.name);
    return res.json({ success: true, data: { replies } });
  } catch (err) {
    console.error("[API AI smart-replies]", err);
    return res.status(500).json({ success: false, message: "AI unavailable" });
  }
});

router.get("/ai/summarize/:roomId", protect, async (req, res) => {
  try {
    const { roomId } = req.params;
    const user = await Profile.findById(req.user.id);
    const isMember = user.friends.some(f => f.id === roomId);
    if (!isMember) return res.status(403).json({ success: false, message: "Forbidden" });

    const messages = await Chat.find(
      { roomId, deleted: false },
      { sender: 1, message: 1, _id: 0 }
    ).sort({ createdAt: 1 }).limit(40).lean();

    const summary = await summarizeChat(messages);
    return res.json({ success: true, data: { summary } });
  } catch (err) {
    console.error("[API AI summarize]", err);
    return res.status(500).json({ success: false, message: "AI unavailable" });
  }
});

module.exports = router;