const nodemailer = require("nodemailer")

const transporter = nodemailer.createTransport({
    service: "gmail",

    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

const SendVerificationEmail = async (email, token) => {
    const VerificationLink =
        `${process.env.CLIENT_URL}/verify-email/${token}`;


    await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: email,
        subject: "Click Below Link to verify your account email ...",

        html: `
                 <h2>Email Verification</h2>
                 
                 <p>Click below to verify your account </p>
                 
                 <a href="${VerificationLink}">
                 Verify Email 
                 </a>
                 `,

    })
}

module.exports = SendVerificationEmail;