const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const emailQueue = require("../../queue/emailQueue");
const { profile: Profile } = require("../../models/user.model");

async function signupUser({ name, email, password, dob }) {

    const existingEmail = await Profile.findOne({ email });

    if (existingEmail)
        throw new Error("Email already registered.");

    const existingName = await Profile.findOne({ name });

    if (existingName)
        throw new Error("Username already taken.");

    const hashedPassword = await bcrypt.hash(password, 10);

    const verificationToken =
        crypto.randomBytes(32).toString("hex");

    const user = await Profile.create({
        name,
        email,
        dob,
        password: hashedPassword,

        verificationToken,
        verificationTokenExpires:
            Date.now() + 24 * 60 * 60 * 1000,
    });

    await emailQueue.add("verify", {
        email: user.email,
        token: verificationToken,
    });

    return user;
}

module.exports = {
    signupUser,
};