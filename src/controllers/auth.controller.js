const bcrypt     = require("bcryptjs");
const jwt        = require("jsonwebtoken");
const crypto     = require("crypto");
const emailQueue = require("../queue/emailQueue");

const { profile: Profile } = require("../models/user.model");
const { loginUser }        = require("../services/auth/auth.service");
const { signupUser }       = require("../services/auth/signup.service");

exports.getSignup = (req, res) => {
    res.render("signup", { alertMessage: null });
};

exports.getLogin = (req, res) => {
    res.render("login");
};

exports.signup = async (req, res) => {
    try {
        await signupUser(req.body);
        res.send("Account created. Please verify your email.");
    } catch (err) {
        res.send(err.message);
    }
};

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const { user, token }     = await loginUser(email, password);

        // BUG FIX: cookie was set with httpOnly only — missing secure and
        // sameSite means it can be sent over HTTP and on cross-site requests.
        res.cookie("token", token, {
            httpOnly: true,
            secure:   process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge:   7 * 24 * 60 * 60 * 1000
        });

        return res.redirect("/dashboard");
    } catch (err) {
        return res.send(err.message);
    }
};

exports.dashboard = async (req, res) => {
    try {
        const user = await Profile.findOne({ email: req.user.email });
        // Pass the JWT token so dashboard.ejs can pass it to the socket auth
        // handshake. The cookie is httpOnly, so client JS cannot read it directly.
        const token = req.cookies.token || "";
        res.render("dashboard", { user, token });
    } catch (err) {
        console.error("Dashboard error:", err);
        res.status(500).send("Server error");
    }
};

exports.logout = (req, res) => {
    res.clearCookie("token");
    res.redirect("/");
};

exports.verifyEmail = async (req, res) => {
    try {
        const { token } = req.params;

        const user = await Profile.findOne({
            verificationToken:        token,
            verificationTokenExpires: { $gt: Date.now() }
        });

        if (!user) return res.send("Invalid or expired token");

        user.isVerified              = true;
        user.verificationToken       = undefined;
        user.verificationTokenExpires = undefined;
        await user.save();

        const Token = jwt.sign(
            { id: user._id, name: user.name, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        // BUG FIX: same missing secure + sameSite as login above.
        res.cookie("token", Token, {
            httpOnly: true,
            secure:   process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge:   7 * 24 * 60 * 60 * 1000
        });

        res.redirect("/dashboard");
    } catch (err) {
        console.error(err);
        res.send("Verification failed");
    }
};