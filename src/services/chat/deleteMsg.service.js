const { chat: Chat } = require("../../models/user.model");
const { DeleteObjectCommand } = require("@aws-sdk/client-s3");
const s3 = require("../../config/s3");

function getKeyFromUrl(url) {
    if (!url) return null;
    const parsed = new URL(url);
    return decodeURIComponent(parsed.pathname.replace(/^\/+/, ""));
}

/**
 * deleteMessage(username, msgId)
 *
 * Called by the API controller as:
 *   deleteMessage(req.user.name, req.params.msgId)
 *
 * Returns { msgId, roomId } so the controller can emit the socket event.
 */
async function deleteMessage(username, msgId) {
    const message = await Chat.findById(msgId);

    if (!message)
        throw new Error("Message not found");

    if (message.sender !== username)
        throw new Error("Unauthorized");

    if (message.deleted)
        throw new Error("Message already deleted");

    // Clean up S3 file if present
    if (message.fileUrl) {
        try {
            const key = getKeyFromUrl(message.fileUrl);
            await s3.send(new DeleteObjectCommand({
                Bucket: process.env.AWS_BUCKET_NAME,
                Key: key,
            }));
        } catch (s3Err) {
            console.error("[S3 delete]", s3Err.message);
            // Non-fatal — still soft-delete in DB
        }
    }

    message.deleted   = true;
    message.message   = "";
    message.fileUrl   = null;
    message.fileType  = null;
    message.fileName  = null;
    message.mimeType  = null;
    message.fileSize  = null;
    message.width     = null;
    message.height    = null;
    message.duration  = null;
    message.thumbnail = null;

    await message.save();

    // Return both ids so the controller can emit message-deleted to the room
    return {
        msgId:  message._id.toString(),
        roomId: message.roomId,
    };
}

module.exports = { deleteMessage };