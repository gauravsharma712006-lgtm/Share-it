const express = require("express");
const router = express.Router();
const { profile, chat } = require('../models/user.model');

const protect = require("../middleware/auth.middleware");


const { UploadDP, ChatUpload } = require("../controllers/upload.controller");

router.post('/uploadProfilePic', protect , UploadDP);
router.post('/uploadChatFile/:roomId', protect , ChatUpload)



module.exports = router;


