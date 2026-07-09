const express    = require('express');
const router     = express.Router();
const protect    = require('../middleware/auth.middleware');

// FIX: was wrongly importing from controllers/api/profile.controller which
// returns JSON. Web routes must render EJS views via the web controller.
const controller = require('../controllers/profile.controller');

router.get('/profile/:name', protect, controller.profile);
router.post('/UpdateProfile/:name', protect, controller.UpdateProfile);

module.exports = router;