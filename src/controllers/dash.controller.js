const { profile: Profile, chat: Chat } = require("../models/user.model");
const crypto = require('crypto');
const {
    acceptFriendRequest
} = require("../services/friend.service");




function generateRoomId(length = 16) {
    return crypto.randomBytes(Math.ceil(length / 2)).toString('hex').slice(0, length);
}




exports.search =  async (req, res) => {
    const searchName = (req.query.name || '').trim();
    if (!searchName) return res.redirect('/dashboard');

    try {
        const { email } = req.user;
        const currentUser = await Profile.findOne({ email }, { name: 1, friends: 1 });

        const users = await Profile.find({
            name:  { $regex: searchName, $options: 'i' },
            email: { $ne: email }
        }, { name: 1, email: 1, profilePic: 1, friendRequests: 1 });

        const usersWithPendingRequest = await Profile.find(
            { friendRequests: currentUser.name },
            { name: 1 }
        );
        const sentRequests = usersWithPendingRequest.map(u => u.name);

        res.render('SU', {
            users,
            email,
            friends:         currentUser.friends,
            currentUserName: currentUser.name,
            sentRequests
        });
    } catch (err) {
        console.error('Search error:', err);
        res.status(500).send('Server error');
    }
};

exports.SendReq = async (req, res) => {
    try {
        const currentUser = await Profile.findOne({ email: req.user.email }, { name: 1 });
        await Profile.updateOne(
            { name: req.params.name },
            { $addToSet: { friendRequests: currentUser.name } }
        );
res.redirect(req.get("Referrer") || "/");    } catch (err) {
        console.error('Send request error:', err);
        res.status(500).send('Server error');
    }
}




exports.AcceptReq = async (req, res) => {

    try {

        await acceptFriendRequest(
            req.user.id,
            req.params.username
        );

        res.redirect("/dashboard");

    } catch (err) {

        res.status(400).send(err.message);

    }

};


exports.DeclineReq = async (req, res) => {
    try {
        const currentUser = await Profile.findOne({ email: req.user.email }, { name: 1 });
        await Profile.updateOne(
            { name: currentUser.name },
            { $pull: { friendRequests: req.params.username } }
        );
        res.redirect('/dashboard');
    } catch (err) {
        console.error('Decline request error:', err);
        res.status(500).send('Server error');
    }
}

exports.DeleteFri = async (req, res) => {
    try {
        const friendName  = req.params.name;
        const currentUser = await Profile.findOne({ email: req.user.email }, { name: 1 });

        await Promise.all([
            Profile.updateOne({ name: friendName },       { $pull: { friends: { name: currentUser.name } } }),
            Profile.updateOne({ name: currentUser.name }, { $pull: { friends: { name: friendName } } })
        ]);
        res.redirect('/dashboard');
    } catch (err) {
        console.error('Remove friend error:', err);
        res.status(500).send('Server error');
    }
}