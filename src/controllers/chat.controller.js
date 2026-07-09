const { profile: Profile, chat: Chat } = require("../models/user.model");



exports.chat = async (req, res) => {
    try {
        const Room_id = req.params.id;
        const CU      = await Profile.findOne({ email: req.user.email });
        const s_name  = CU.name;

        const friend = CU.friends.find(f => f.id === Room_id);
        if (!friend) return res.status(404).send('Friend not found');

        const RU = await Profile.findOne({ name: friend.name });
        if (!RU)  return res.status(404).send('User not found');

        const messages = await Chat.find({ roomId: Room_id }).sort({ createdAt: 1 });

        res.render('chat', {
            r_name: RU.name,
            r_pic:  RU.profilePic || null,
            s_name,
            Room_id,
            messages,
            token: req.cookies.token || ""
        });
    } catch (err) {
        console.error('Chat route error:', err);
        res.status(500).send('Server error');
    }
}