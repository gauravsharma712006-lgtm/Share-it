require('dotenv').config();

const mongoose = require('mongoose');

// ── ✅ Fix: handle connection events so a dropped connection in
//    production is logged and auto-recovered by Mongoose
// mongoose.connect(process.env.MONGO_URI)
//     .then(() => console.log('Mongo Connected 😎'))
//     .catch(err => {
//         console.error('Mongo initial connection error:', err);
//         process.exit(1); // can't run without DB — fail fast
//     });

mongoose.connection.on('disconnected', () => console.warn('Mongo disconnected — retrying…'));
mongoose.connection.on('reconnected', () => console.log('Mongo reconnected'));
mongoose.connection.on('error', err => console.error('Mongo error:', err));

// ── Schemas ────────────────────────────────────────────────────────────

const UserSchema = new mongoose.Schema({
    name: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    dob: {
        type: Date
    },
    password: String,
    profilePic: { type: String, default: null },

    friends: [{ name: String, id: String, profilePic: String }],
    friendRequests: [{ type: String }],
    isVerified: {
        type: Boolean,
        default: false,
    },
    fcmToken: { type: String, default: null },

    verificationToken: String,

    verificationTokenExpires: Date,

});

const MessageSchema = new mongoose.Schema({
    roomId:   String,
    sender:   String,
    message:  { type: String, default: '' },

    // ── existing file fields (unchanged) ──
    fileUrl:  { type: String, default: null },
    fileType: { type: String, default: null },      // 'image'|'video'|'audio'|'file'

    // ── new rich-media metadata ──
    fileName: { type: String, default: null },      // original filename shown in UI
    mimeType: { type: String, default: null },      // e.g. 'image/jpeg'
    fileSize: { type: Number, default: null },      // bytes
    width:    { type: Number, default: null },      // image/video width px
    height:   { type: Number, default: null },      // image/video height px
    duration: { type: Number, default: null },      // audio/video seconds
    thumbnail:{ type: String, default: null },      // S3 URL of video thumbnail


    

    deleted:  { type: Boolean, default: false },

    
}, {
    timestamps: { createdAt: 'createdAt', updatedAt: false }
});

const Profile = mongoose.model('profile', UserSchema);
const Chat = mongoose.model('chat', MessageSchema);

module.exports = { profile: Profile, chat: Chat };