const { profile: Profile } = require("../../models/user.model");
const { success, error } = require("../../utils/apiResponse");
const {
    acceptFriendRequest ,
    removeFriend: removeFriendService,
} = require("../../services/friend.service");

exports.searchUsers = async (req, res) => {

    try {

        const search = (req.query.q || "").trim();

        if (!search) {
            return success(res, []);
        }

        const currentUser = await Profile.findById(req.user.id);

        const users = await Profile.find({
            name: {
                $regex: search,
                $options: "i"
            },
            _id: {
                $ne: currentUser._id
            }
        }).select(
            "name email profilePic friends friendRequests"
        );

        const result = users.map(user => ({

            id: user._id,

            name: user.name,

            email: user.email,

            profilePic: user.profilePic,

            isFriend:
                currentUser.friends.some(
                    f => f.name === user.name
                ),

            requestSent:
                user.friendRequests.includes(
                    currentUser.name
                )

        }));

        return success(res, result);

    } catch (err) {

        return error(
            res,
            "Failed to search users"
        );

    }

};


exports.sendFriendRequest = async (req, res) => {

    try {

        const receiverId = req.params.id;

        if (receiverId === req.user.id) {
            return error(res, "You cannot send a request to yourself", 400);
        }

        const sender = await Profile.findById(req.user.id);

        const receiver = await Profile.findById(receiverId);

        if (!receiver) {
            return error(res, "User not found", 404);
        }

        const alreadyFriend = sender.friends.some(
            f => f.name === receiver.name
        );

        if (alreadyFriend) {
            return error(res, "Already friends", 400);
        }

        if (
            receiver.friendRequests.includes(sender.name)
        ) {
            return error(
                res,
                "Friend request already sent",
                400
            );
        }

        receiver.friendRequests.push(sender.name);

        await receiver.save();

        return success(
            res,
            {},
            "Friend request sent"
        );

    } catch (err) {

        return error(
            res,
            "Unable to send friend request"
        );

    }

};




exports.acceptRequest = async (req, res) => {

    try {

        const roomId =
            await acceptFriendRequest(
                req.user.id,
                req.params.username
            );

        return success(
            res,
            { roomId },
            "Friend request accepted"
        );

    } catch (err) {

        return error(
            res,
            err.message,
            400
        );

    }

};


exports.getFriends = async (req, res) => {

    try {

        const user = await Profile.findById(req.user.id)
            .select("friends");

        return success(
            res,
            user.friends
        );

    } catch (err) {

        return error(
            res,
            "Failed to fetch friends"
        );

    }

};


exports.getFriendRequests = async (req, res) => {

    try {

        const user = await Profile.findById(req.user.id)
            .select("friendRequests");

        const requests = await Profile.find({

            name: {
                $in: user.friendRequests
            }

        }).select(
            "name email profilePic"
        );

        return success(
            res,
            requests
        );

    } catch (err) {

        return error(
            res,
            "Unable to fetch requests"
        );

    }

};

exports.rejectRequest = async (req, res) => {

    try {

        await Profile.updateOne(

            { _id: req.user.id },

            {
                $pull: {
                    friendRequests: req.params.username
                }
            }

        );

        return success(
            res,
            {},
            "Friend request rejected"
        );

    } catch {

        return error(
            res,
            "Unable to reject request"
        );

    }

};

exports.removeFriend = async (req, res) => {
  try {
    await removeFriendService(req.user.id, req.params.id);

    return success(res, {}, "Friend removed");
  } catch (err) {
    return error(res, err.message, 400);
  }
};