require('dotenv').config();
const multer   = require('multer');
const multerS3 = require('multer-s3');
const path     = require("path");
const s3       = require("./s3");

const BUCKET = process.env.AWS_BUCKET_NAME;


// ── Filters ──────────────────────────────────────────────────────────

const imageFilter = (req, file, cb) => {
    // ✅ Bug 1 fixed: was checking extension but mimetype is more reliable
    // e.g. a renamed .exe as .jpg would pass the old check
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error("Only JPG, PNG or WebP allowed for profile picture"), false);
};

const chatFilter = (req, file, cb) => {
    const blocked = [".exe", ".bat", ".sh", ".cmd"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (blocked.includes(ext)) cb(new Error("File type not allowed"), false);
    else cb(null, true);
};


// ── File type helper ─────────────────────────────────────────────────
function getFileType(mimetype) {
    // ✅ Chrome reports audio-only webm as video/webm — treat it as audio
    if (mimetype === "video/webm") return "audio";
    if (mimetype.startsWith("image/")) return "image";
    if (mimetype.startsWith("video/")) return "video";
    if (mimetype.startsWith("audio/")) return "audio";
    return "file";
}


// ── Content type helper ──────────────────────────────────────────────
// ✅ Bug 2 fixed: multerS3.AUTO_CONTENT_TYPE was passing video/webm
// for voice recordings (Chrome MediaRecorder quirk).
// We manually correct it so the audio player works in the browser.

function resolveContentType(req, file, cb) {
    let mime = file.mimetype;

    // Chrome reports audio-only webm recordings as video/webm
    if (mime === "video/webm") mime = "audio/webm";

    cb(null, mime);
}


// ── Profile picture upload ───────────────────────────────────────────

const uploadProfilePic = multer({
    fileFilter: imageFilter,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
    storage: multerS3({
        s3,
        bucket: BUCKET,
        contentType: resolveContentType, // ✅ consistent with chat
        metadata: (req, file, cb) => {
            cb(null, { uploadedBy: req.user.email });
        },
        key: (req, file, cb) => {
            // ✅ Bug 3 fixed: sanitize email to avoid stray slashes in S3 key
            const safeEmail = req.user.email.replace(/[^a-zA-Z0-9]/g, "-");
            const ext       = path.extname(file.originalname).toLowerCase();
            cb(null, `profile-pictures/${safeEmail}-${Date.now()}${ext}`);
        }
    })
});


// ── Chat file upload ─────────────────────────────────────────────────

const uploadChatFile = multer({
    fileFilter: chatFilter,
    limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB
    storage: multerS3({
        s3,
        bucket: BUCKET,
        contentType: resolveContentType, // ✅ fixes video/webm → audio/webm
        metadata: (req, file, cb) => {
    // ✅ correct video/webm before storing fileType in metadata
    const correctedMime = file.mimetype === "video/webm" ? "audio/webm" : file.mimetype;
    cb(null, {
        uploadedBy: req.user.email,
        fileType:   getFileType(correctedMime)
    });
},
        key: (req, file, cb) => {
            // ✅ Bug 4 fixed: original filename could contain spaces or special
            // chars that break S3 URLs — sanitize it
            const safeName = path.basename(file.originalname)
                               .replace(/[^a-zA-Z0-9._-]/g, "-");
            cb(null, `chat-files/${Date.now()}-${safeName}`);
        }
    })
});


module.exports = { uploadProfilePic, uploadChatFile, getFileType };