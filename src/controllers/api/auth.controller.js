const { success, error } = require("../../utils/apiResponse");
const { loginUser }      = require("../../services/auth/auth.service");
const { signupUser }     = require("../../services/auth/signup.service");

exports.health = (req, res) => {
    success(res, { version: "1.0.0" }, "Share-It API is running");
};

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const { user, token }     = await loginUser(email, password);

        return success(res, {
            token,
            user: {
                id:         user._id,
                name:       user.name,
                email:      user.email,
                profilePic: user.profilePic,
                dob:        user.dob,
            },
        }, "Login successful");

    } catch (err) {
        return error(res, err.message, 401);
    }
};

/**
 * POST /api/signup
 * Body: { name, email, password, dob }
 *
 * Creates the account and queues a verification email.
 * The mobile client should tell the user to check their email —
 * they cannot log in until they click the verification link.
 */
exports.signup = async (req, res) => {
    try {
        const { name, email, password, dob } = req.body;

        if (!name?.trim() || !email?.trim() || !password?.trim()) {
            return error(res, "Name, email and password are required", 400);
        }

        if (password.length < 8) {
            return error(res, "Password must be at least 8 characters", 400);
        }

        await signupUser({ name: name.trim(), email: email.trim().toLowerCase(), password, dob });

        return success(res, {}, "Account created. Please verify your email before logging in.");

    } catch (err) {
        return error(res, err.message, 400);
    }
};