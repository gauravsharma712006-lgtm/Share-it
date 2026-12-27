const express = require('express')
const jwt = require('jsonwebtoken')
const bcrypt = require('bcrypt')
const router = express.Router()
const pool = require('../config/db')
const crypto = require('node:crypto');
const { send_verification_email, send_forgot_password_email } = require('../service/nodemailer');
const { VERIFY_EMAIL } = require('../db/queries');
const { REGISTER_USER } = require('../db/queries');
const { REPLACE_VERIFICATION_TOKEN } = require('../db/queries');
const { FIND_USER_FOR_LOGIN } = require('../db/queries');
const { REPLACE_RESET_TOKEN } = require('../db/queries');











router.post('/register', async (req, res) => {


    const { username, email, password, dob } = req.body;

    if (!username || !email || !password) {
        return res.status(400).json({ error: 'All fields are required' });
    }
    const existingUser = await pool.query('SELECT id, username, email FROM users WHERE email = $1', [email]);

    // Check if the user already exists in the database
    if (existingUser.rows.length > 0) {
        return res.status(409).json({ error: 'User already exists' });
    }

    // if the user does not exist, proceed to register the new user

    console.log("No existing user");

    try {

        const hashedpassword = await bcrypt.hash(password, 10)

        const verificationToken = crypto.randomBytes(32).toString('hex');
        const tokenHash = crypto.createHash('sha256').update(verificationToken).digest('hex');

        // Create a new user in the database with the hashed password and verification token
        await pool.query(REGISTER_USER, [username, email, dob, hashedpassword, tokenHash, new Date(Date.now() + 3600000)]); // Token expires in 1 hour
        // Generate a JWT token for the newly registered user


        await send_verification_email(email, verificationToken);

        res.status(201).json({ message: "Check your email to verify your account." });
    } catch (error) {

        if (error.code === '23505') {
            return res.status(409).json({ error: 'Email or username already exists' });
        }
        console.error('Registration failed:', error.code || error.name);
        res.status(500).json({ error: 'Registration failed' });
    }
});




router.post('/login', async (req, res) => {


    const { email, password } = req.body;

    try {
        const result = await pool.query(

            FIND_USER_FOR_LOGIN,
            [email]
        );


        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const hashedpassword = result.rows[0].password_hash;

        if (!await bcrypt.compare(password, hashedpassword)) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        if (!result.rows[0].email_verified_at) {
            return res.status(403).json({ error: 'Email not verified' });
        }

        const token = jwt.sign({ email }, process.env.JWT_SECRET, { expiresIn: '1h' });

        res.cookie('token', token, { httpOnly: true, sameSite: 'strict' });

        const { id, username, email: userEmail } = result.rows[0];

        return res.json({ id, username, email: userEmail });

    } catch (error) {
        console.error('Login failed:', error.code || error.name);
        res.status(500).json({ error: 'Login failed' });
    }
});















router.get('/verify-email', async (req, res) => {
    const { token } = req.query;

    if (!token) {
        return res.status(400).json({ error: 'Verification token is required' });
    }


    try {

        const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
        const result = await pool.query(VERIFY_EMAIL, [tokenHash]);

        if (result.rowCount === 0) {
            return res.status(400).json({ error: 'Invalid or expired verification token' });
        }

        return res.status(200).json({ message: 'Email verified successfully' });


    } catch (error) {
        console.error('Email verification failed:', error);
        res.status(500).json({ error: 'Email verification failed' });
    }
});
// To verify email and get it verified in the database, 
// this route will be called when the user clicks on the verification link sent to their email. 
// It checks if the token is valid and not expired, and if so, it updates the user's record to mark their email as verified.


router.get('/resend-verification-email', async (req, res) => {
    const { email } = req.query;

    try {
        const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        if (result.rows[0].email_verified_at) {
            return res.status(400).json({ error: 'Email is already verified' });
        }

        const verificationToken = crypto.randomBytes(32).toString('hex');
        const verificationTokenHash = crypto.createHash('sha256').update(verificationToken).digest('hex');

        const update = await pool.query(
            REPLACE_VERIFICATION_TOKEN,
            [email, verificationTokenHash, new Date(Date.now() + 3600000)]
        );

        if (update.rowCount === 0) {
            return res.status(429).json({
                error: 'Please wait 60 seconds before requesting another email.'
            });
        }


        await send_verification_email(email, verificationToken);
        res.status(200).json({ message: 'Verification email sent' });

    } catch (error) {
        console.error('Failed to resend verification email:', error);
        res.status(500).json({ error: 'Failed to resend verification email' });
    }
});
/*
SELECT user
  ↓
Check user exists
  ↓
Check email is verified
  ↓
Generate token
  ↓
Conditional UPDATE token, expiry, and last-sent time
  ↓
Check rowCount
  ↓
1 row → send email
0 rows → return 429

*/





router.post('/forgot-password', async (req, res) => {
    const { email } = req.body;

    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);

    if (result.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');

    await pool.query(
        REPLACE_RESET_TOKEN,
        [email, resetTokenHash, new Date(Date.now() + 3600000)] // Token expires in 1 hour
    );

    await send_forgot_password_email(email, resetToken);

    res.status(200).json({ message: 'Password reset email sent' });
});






router.get('/reset-password', async (req, res) => {
    const { token } = req.query;

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const result = await pool.query(
        'SELECT * FROM users WHERE password_reset_token_hash = $1 AND password_reset_expires_at > NOW()',
        [tokenHash]
    );

    if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Invalid or expired reset token' });
    }

    res.status(200).json({ message: 'Reset token is valid' });
});






router.post("/reset-password", async (req, res) => {
    const { token, newPassword } = req.body;

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const newPasswordHash = await bcrypt.hash(newPassword, 10);

    const result = await pool.query(
        `UPDATE users
   SET password_hash = $1,
       password_reset_token_hash = NULL,
       password_reset_expires_at = NULL
   WHERE password_reset_token_hash = $2
     AND password_reset_expires_at > NOW()
   RETURNING id`,
        [newPasswordHash, tokenHash]
    );

    if (result.rowCount === 0) {
        return res.status(400).json({ error: 'Invalid or expired reset token' });
    }

    res.status(200).json({ message: 'Password reset successfully' });
});







router.get('/login', (req, res) => {
    res.send('Login route is working fine');
})

router.get('/logout', (req, res) => {
    res.clearCookie('token');
    res.json({ message: 'Logged out successfully' });
});

router.get('/api/health/db', async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT 1 AS ok');
        res.json(rows[0]);
    } catch (error) {
        console.error('Database check failed:', error.code || error.name);
        res.status(503).json({ error: 'Database connection failed' });
    }
});
// Health check endpoint for the authentication service

module.exports = router;