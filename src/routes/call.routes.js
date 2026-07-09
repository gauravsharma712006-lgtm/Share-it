const express = require("express");
const protect = require("../middleware/auth.middleware");
const { profile , chat }                                    = require('../models/user.model');

const {call }= require("../controllers/call.controller");

const router = express.Router();


router.get('/call',protect,call);





module.exports = router;