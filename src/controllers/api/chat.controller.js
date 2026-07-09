const { profile: Profile } = require("../../models/user.model");
const { success, error } = require("../../utils/apiResponse");
// Add this import at the top
const { deleteMessage } = require("../../services/chat/deleteMsg.service");



const {
    getMessages
} = require("../../services/chat/chat.service");











exports.chatList = async (req, res) => {

    try {

        const user = await Profile
            .findById(req.user.id)
            .select("friends");

        return success(
            res,
            user.friends
        );

    } catch (err) {

        return error(
            res,
            "Unable to load chats"
        );

    }

};



exports.getMessages = async (req, res) => {

    try {

       const page =
Number(req.query.page) || 1;

const limit =
Number(req.query.limit) || 30;

const messages =
await getMessages(

    req.params.roomId,

    page,

    limit

);

return success(

    res,

    {

        page,

        limit,

        messages

    }

);

      

    } catch (err) {

        return error(
            res,
            err.message,
            404
        );

    }

};

exports.deleteMessage = async (req, res) => {

    try {

        const result = await deleteMessage(
            req.user.name,
            req.params.msgId
        );

        req.app
            .get("io")
            .to(result.roomId)
            .emit("message-deleted", {
                msgId: result.msgId,
            });

        return success(
            res,
            {},
            "Message deleted"
        );

    } catch (err) {

        return error(
            res,
            err.message,
            400
        );

    }

};