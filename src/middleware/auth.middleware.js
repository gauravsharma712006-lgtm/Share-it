const jwt = require("jsonwebtoken");

module.exports = (req, res, next) => {

    let token = null;

    // Web
    if (req.cookies?.token) {
        token = req.cookies.token;
    }

    // React Native
    if (!token && req.headers.authorization?.startsWith("Bearer ")) {
        token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {

        // API
        if (req.originalUrl.startsWith("/api")) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        // Website
        return res.redirect("/");
    }

    try {

        req.user = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        next();

    } catch {

        if (req.originalUrl.startsWith("/api")) {
            return res.status(401).json({
                success: false,
                message: "Invalid token"
            });
        }

        return res.redirect("/");
    }

};