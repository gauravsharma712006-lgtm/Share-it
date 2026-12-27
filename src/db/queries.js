// src/db/queries.js
module.exports = {
  CHECK_DATABASE: `SELECT 1 AS ok`,

  REGISTER_USER: `
    INSERT INTO users (
      username, email, dob, password_hash,
      email_verification_token_hash, email_verification_expires_at , email_verification_last_sent_at
    )
    VALUES ($1, $2, $3, $4, $5, $6  , NOW() )
    RETURNING id, username, email
  `,

  FIND_USER_FOR_LOGIN: `
    SELECT id, username, email, password_hash, email_verified_at
    FROM users
    WHERE email = $1
  `,

  FIND_SESSION_USER: `
    SELECT id, username, email, email_verified_at
    FROM users
    WHERE email = $1
  `,

  VERIFY_EMAIL: `
    UPDATE users
    SET email_verified_at = NOW(),
        email_verification_token_hash = NULL,
        email_verification_expires_at = NULL
    WHERE email_verification_token_hash = $1
      AND email_verification_expires_at > NOW()
      AND email_verified_at IS NULL
    RETURNING id
  `,

 REPLACE_VERIFICATION_TOKEN: `
  UPDATE users
  SET email_verification_token_hash = $2,
      email_verification_expires_at = $3,
      email_verification_last_sent_at = NOW()
  WHERE email = $1
    AND email_verified_at IS NULL
    AND (
      email_verification_last_sent_at IS NULL
      OR email_verification_last_sent_at <= NOW() - INTERVAL '60 seconds'
    )
  RETURNING id
`,

  REPLACE_RESET_TOKEN: `
    UPDATE users
    SET password_reset_token_hash = $2,
        password_reset_expires_at = $3
    WHERE email = $1
    RETURNING id
  `,

  SEND_FRIEND_REQUESTS : `
  UPDATE friend_requests 
  SET reciever_id = $1,
      sender_id = $2,
       status = 'pending';
  
  
  
  
  
  
  `
};