const { chat: Chat } =
require("../../models/user.model");

async function getMessages(

    roomId,

    page = 1,

    limit = 30

) {

    const skip = (page - 1) * limit;

    const messages = await Chat.find({

        roomId,

        deleted: false

    })

    .sort({ createdAt: -1 })

    .skip(skip)

    .limit(limit)

    .lean();

    return messages.reverse();

}

module.exports = {

    getMessages

};