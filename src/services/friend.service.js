const crypto = require("crypto");
const { profile: Profile } = require("../models/user.model");

function generateRoomId(length = 16) {
    return crypto
        .randomBytes(Math.ceil(length / 2))
        .toString("hex")
        .slice(0, length);
}

async function acceptFriendRequest(userId, senderName) {

    const roomId = generateRoomId();

    const [acceptor, sender] = await Promise.all([
        Profile.findById(userId),
        Profile.findOne({ name: senderName }),
    ]);

    if (!acceptor)
        throw new Error("Current user not found");

    if (!sender)
        throw new Error("Sender not found");

    const alreadyFriend = acceptor.friends.some(
        f => f.name === sender.name
    );

    if (alreadyFriend)
        throw new Error("Already friends");

    await Promise.all([

        Profile.updateOne(
            { _id: sender._id },
            {
                $addToSet: {
                    friends: {
                        id: roomId,
                        name: acceptor.name,
                        profilePic: acceptor.profilePic || null
                    }
                }
            }
        ),

        Profile.updateOne(
            { _id: acceptor._id },
            {
                $addToSet: {
                    friends: {
                        id: roomId,
                        name: sender.name,
                        profilePic: sender.profilePic || null
                    }
                },
                $pull: {
                    friendRequests: sender.name
                }
            }
        )

    ]);

    return roomId;
}

async function removeFriend(userId, roomId) { const currentUser = await Profile.findById(userId); if (!currentUser) throw new Error("Current user not found"); const friend = currentUser.friends.find(f => f.id === roomId); if (!friend) throw new Error("Friend not found"); await Promise.all([Profile.updateOne({ _id: currentUser._id }, { $pull: { friends: { id: roomId } } }), Profile.updateOne({ name: friend.name }, { $pull: { friends: { id: roomId } } })]); }


module.exports = {
    acceptFriendRequest,
     removeFriend

};