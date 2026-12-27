const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({

    service: "gmail",
    auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
    },
});


const send_verification_email = async (email, verificationToken) => {
    const mailOptions = {
        from: process.env.GMAIL_USER,
        to: email,
        subject: 'Verify your email',
        html: `
            <p>Please click the link below to verify your email:</p>

       <a href="${process.env.APP_URL}/confirm-email?token=${verificationToken}">Verify Email</a>        `,
    
    
    };

    await transporter.sendMail(mailOptions);
};


const send_forgot_password_email = async (email, resetToken) => {
    const mailOptions = {
        from: process.env.GMAIL_USER,
        to: email,
        subject: 'Reset your password',
        html: `
            <p>Please click the link below to reset your password:</p>
            <a href="${process.env.APP_URL}/change-password?token=${resetToken}">Reset Password</a>
        `,
    };

    await transporter.sendMail(mailOptions);
};

module.exports = { send_verification_email, send_forgot_password_email };