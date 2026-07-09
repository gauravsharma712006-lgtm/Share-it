const { uploadProfilePic, uploadChatFile, getFileType }    = require('../config/multerConfig');
const { profile: Profile, chat: Chat } = require("../models/user.model");










exports.UploadDP = (req, res) => {
    uploadProfilePic.single('profilePic')(req, res, async (err) => {
        if (err) {
            console.error('Multer error:', err.message);
            return res.status(400).json({ error: err.message });
        }
        if (!req.file) return res.status(400).json({ error: 'No file received' });

        try {
            const s3Url      = req.file.location;
            const currentUser = await Profile.findOne({ email: req.user.email });

            await Promise.all([
                Profile.findOneAndUpdate(
                    { email: req.user.email },
                    { $set: { profilePic: s3Url } }
                ),
                Profile.updateMany(
                    { 'friends.name': currentUser.name },
                    { $set: { 'friends.$[elem].profilePic': s3Url } },
                    { arrayFilters: [{ 'elem.name': currentUser.name }] }
                )
            ]);

            res.json({ success: true, url: s3Url });
        } catch (dbErr) {
            console.error('DB error:', dbErr);
            res.status(500).json({ error: 'Failed to save to database' });
        }
    });
}


exports.ChatUpload = (req, res) => {
    uploadChatFile.single('chatFile')(req, res, async (err) => {
        if (err) return res.status(400).json({ error: err.message });
        try {
            if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

            const { roomId } = req.params;
            const user       = await Profile.findOne({ email: req.user.email });
            const fileUrl    = req.file.location;

            // Correct Chrome's video/webm quirk (same as before)
            const correctedMime = req.file.mimetype === 'video/webm'
                ? 'audio/webm'
                : req.file.mimetype;
            const fileType = getFileType(correctedMime);

            // ── new metadata sent by mobile client as form fields ──
            const fileName = req.body.fileName
                || req.file.originalname.replace(/^\d+-/, '')
                || null;
            const mimeType = req.body.mimeType || correctedMime || null;
            const fileSize = req.body.fileSize
                ? Number(req.body.fileSize)
                : (req.file.size || null);
            const width    = req.body.width    ? Number(req.body.width)    : null;
            const height   = req.body.height   ? Number(req.body.height)   : null;
            const duration = req.body.duration ? Number(req.body.duration) : null;

            const saved = await Chat.create({
                roomId,
                sender:   user.name,
                message:  '',
                fileUrl,
                fileType,
                fileName,
                mimeType,
                fileSize,
                width,
                height,
                duration,
            });

            // Emit to room — include all new fields so live receivers render correctly
            req.app.get('io').to(roomId).emit('receive-message', {
                msgId:     saved._id.toString(),
                sender:    user.name,
                message:   '',
                fileUrl,
                fileType,
                fileName,
                mimeType,
                fileSize,
                width,
                height,
                duration,
                createdAt: saved.createdAt,
            });

           return res.json({
                success: true,
                message: {
                    msgId:    saved._id.toString(),
                    sender:   user.name,   // ← ADD THIS
                    fileUrl,
                    fileType,
                    fileName,
                    mimeType,
                    fileSize,
                    width,
                    height,
                    duration,
                    createdAt: saved.createdAt,
                }
            });
        } catch (dbErr) {
            console.error('Chat upload error:', dbErr);
            return res.status(500).json({ error: 'Upload failed' });
        }
    });
};
