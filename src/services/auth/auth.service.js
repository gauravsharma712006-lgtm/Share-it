const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const { profile: Profile } = require("../../models/user.model");

async function loginUser(email, password) {
    const user = await Profile.findOne({ email });

    if (!user) {
        throw new Error("Invalid credentials");
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
        throw new Error("Invalid credentials");
    }

    if (!user.isVerified) {
        throw new Error("Please verify your email first");
    }

    const token = jwt.sign(
        {
            id: user._id,
            name: user.name,
            email: user.email,
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "7d",
        }
    );

    return {
        token,
        user,
    };
}

module.exports = {
    loginUser,
};