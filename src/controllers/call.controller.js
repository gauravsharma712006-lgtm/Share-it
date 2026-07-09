const { profile: Profile, chat: Chat } = require("../models/user.model");



exports.call = async (req, res) => {
    const { peer, roomId, type, mode } = req.query;
    try {
        const user = await Profile.findOne({ email: req.user.email });
        console.log("req.user =", req.user);
        console.log("query =", req.query);
        if (!user) return res.redirect('/login');
       res.render("call", {
    currentUser: user.name,
    peerUser: peer || "",
    roomId: roomId || "",
    callType: type || "video",
    callMode: mode || "",
    token: req.cookies.token || ""
});
    } catch (err) {
        console.error('Call route error:', err);
        res.status(500).send('Server error');
    }
};
