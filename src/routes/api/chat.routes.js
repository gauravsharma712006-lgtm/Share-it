const express = require("express");

const router = express.Router();

const protect =
require("../../middleware/auth.middleware");

const controller =
require("../../controllers/api/chat.controller");

router.get(
    "/chats",
    protect,
    controller.chatList
);

router.get(
    "/chats/:roomId/messages",
    protect,
    controller.getMessages
);

router.delete(
    "/chat/message/:msgId",
    protect,
    controller.deleteMessage
);


module.exports = router;