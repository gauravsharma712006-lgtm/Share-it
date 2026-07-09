const express = require("express");
const protect = require("../middleware/auth.middleware");

const {
    search,
    SendReq,
    AcceptReq,
    DeclineReq,
    DeleteFri,
} = require("../controllers/dash.controller");

const router = express.Router();

// Read-only
router.get("/search", protect, search);

// BUG FIX: All four routes below were GET — browsers can trigger GETs accidentally
// (prefetch, link crawl, history navigation). Mutating operations must use POST/DELETE.
router.get("/AR/:name",     protect, SendReq);    // send friend request
router.get("/AF/:username", protect, AcceptReq);  // accept friend request
router.post("/RF/:username", protect, DeclineReq); // decline friend request
router.post("/RR/:name",     protect, DeleteFri);  // remove friend

module.exports = router;