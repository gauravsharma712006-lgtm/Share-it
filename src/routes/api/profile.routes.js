const express = require("express");

const router = express.Router();

const protect = require("../../middleware/auth.middleware");


const controller =
require("../../controllers/api/profile.controller");


router.put("/me", protect, controller.updateProfile);
router.get("/me", protect, controller.me);
// src/routes/api/profile.routes.js — ADD this line
router.post('/me/fcm-token', protect, controller.saveFcmToken);


module.exports = router;