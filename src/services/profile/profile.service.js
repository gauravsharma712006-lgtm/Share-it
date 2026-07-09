const { profile: Profile } = require("../../models/user.model");
const ApiError = require("../../utils/ApiError");

async function updateProfile(userId, body){

    const user = await Profile.findById(userId);

    if(!user)
        throw new ApiError("User not found",404);

    if(body.name)
        user.name = body.name;

    if(body.dob)
        user.dob = body.dob;

    await user.save();

    return user;

}

module.exports={
    updateProfile
}