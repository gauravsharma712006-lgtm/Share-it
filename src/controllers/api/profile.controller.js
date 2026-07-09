const { profile: Profile } = require("../../models/user.model");
const { success, error }   = require("../../utils/apiResponse");

// BUG FIX: imported but never required — updateProfile was called as a bare
// function that doesn't exist in scope, causing a ReferenceError on every call.
const { updateProfile } = require("../../services/profile/profile.service");

exports.me = async (req, res) => {
    try {
        const user = await Profile.findById(req.user.id)
            .select("-password -verificationToken -verificationTokenExpires");

        return success(res, user);
    } catch (err) {
        return error(res, "Failed to fetch profile");
    }
};

exports.updateProfile = async (req, res) => {
    try {
        // BUG FIX: was missing try/catch — any DB error would crash the process.
        // Also missing the import above, so updateProfile() was a ReferenceError.
        const user = await updateProfile(req.user.id, req.body);
        return success(res, user, "Profile Updated");
    } catch (err) {
        return error(res, err.message, err.statusCode || 500);
    }
};

exports.saveFcmToken = async (req, res) => {
  try {
    const { fcmToken } = req.body;
    if (!fcmToken) return error(res, "fcmToken required", 400);
    await Profile.findByIdAndUpdate(req.user.id, { fcmToken });
    return success(res, {}, "FCM token saved");
  } catch (err) {
    return error(res, err.message, 500);
  }
};