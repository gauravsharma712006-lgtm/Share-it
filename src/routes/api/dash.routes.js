const express = require("express");

const router = express.Router();

const protect =
require("../../middleware/auth.middleware");

const controller =
require("../../controllers/api/dash.controller");

router.post(
    "/friends/accept/:username",
    protect,
    controller.acceptRequest
);



router.get(
    "/users/search",
    protect,
    controller.searchUsers
);



router.post(
    "/friends/request/:id",
    protect,
    controller.sendFriendRequest
);


router.get(
    "/friends",
    protect,
    controller.getFriends
);

router.get(
    "/friends/requests",
    protect,
    controller.getFriendRequests
);

router.delete(
    "/friends/request/:username",
    protect,
    controller.rejectRequest
);


router.delete(
  "/friends/:id",
  (req, res, next) => {
    console.log("DELETE HIT:", req.params.id);
    next();
  },
  protect,
  controller.removeFriend
);


module.exports = router;