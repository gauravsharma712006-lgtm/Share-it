const { profile: Profile, chat: Chat } = require("../models/user.model");
const jwt = require('jsonwebtoken');


exports.profile = async (req, res) => {
    try {
        const CU      = await Profile.findOne({ email: req.user.email });
        const message = req.query.error   === 'exists'  ? 'Name or Email already taken!' : null;
        const success = req.query.success === 'updated' ? 'Profile Updated!'             : null;
        res.render('profile', {
            user:      CU,
            alertMsg:  message || success || null,
            alertType: message ? 'error' : 'success'
        });
    } catch (err) {
        console.error('Profile route error:', err);
        res.status(500).send('Server error');
    }
}


exports.UpdateProfile =  async (req, res) => {
    const name = req.params.name;
    const { Newname, Newemail, Newdob } = req.body;
    try {
        const currentUser = await Profile.findOne({ name });
        if (!currentUser) return res.status(404).send('User not found');

        const [EU, AU] = await Promise.all([
            Profile.findOne({ email: Newemail, _id: { $ne: currentUser._id } }),
            Profile.findOne({ name:  Newname,  _id: { $ne: currentUser._id } })
        ]);
        if (EU || AU) return res.redirect(`/profile/${name}?error=exists`);

        await Profile.updateOne({ name }, { $set: { name: Newname, email: Newemail, dob: Newdob } });

        await Promise.all([
            Profile.updateMany(
                { 'friends.name': name },
                { $set: { 'friends.$[elem].name': Newname } },
                { arrayFilters: [{ 'elem.name': name }] }
            ),
            Profile.updateMany(
                { friendRequests: name },
                { $set: { 'friendRequests.$[elem]': Newname } },
                { arrayFilters: [{ 'elem': name }] }
            )
        ]);

       const newToken = jwt.sign(
    { id: currentUser._id, name: Newname, email: Newemail },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
);
        res.cookie('token', newToken, { httpOnly: true, sameSite: 'strict' });
        res.redirect(`/profile/${Newname}?success=updated`);
    } catch (err) {
        console.error('UpdateProfile error:', err);
        res.status(500).send('Server error');
    }
}

