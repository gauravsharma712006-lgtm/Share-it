const express = require("express");

const router = express.Router();

const protect =
require("../../middleware/auth.middleware");

const controller =
require("../../controllers/api/upload.controller");

router.post(

    "/upload/profile",

    protect,

    controller.uploadProfilePicture

);

router.post(

    "/upload/chat/:roomId",

    protect,

    controller.uploadChatFile

);

module.exports = router;