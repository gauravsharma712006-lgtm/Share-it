const express = require("express");
const router = express.Router();
const protect = require("../middleware/auth.middleware");
const {loginLimiter} = require("../middleware/rateLimiter")


const {
  getSignup,
  getLogin,
  signup,
  login,
  dashboard,
  logout,
  verifyEmail,
} = require("../controllers/auth.controller");



router.get("/signup", getSignup);
router.post("/signup",loginLimiter, signup);

router.get("/", getLogin);
router.post("/login",loginLimiter, login);

router.get("/dashboard", protect, dashboard);

router.get("/logout", logout);

router.get("/verify-email/:token", verifyEmail);

module.exports = router;