const express        = require("express");
const router         = express.Router();
const { loginLimiter } = require("../../middleware/rateLimiter");
const authController = require("../../controllers/api/auth.controller");

router.get("/health",  authController.health);
router.post("/login",  loginLimiter, authController.login);
router.post("/signup", loginLimiter, authController.signup);

module.exports = router;