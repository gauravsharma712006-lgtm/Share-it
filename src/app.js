const express     = require("express");
const path        = require("path");
const cookieParser = require("cookie-parser");
const session     = require("express-session");
const { RedisStore } = require("connect-redis");

const authRoutes    = require("./routes/auth.routes");
const callRoutes    = require("./routes/call.routes");
const chatRoutes    = require("./routes/chat.routes");
const dashRoutes    = require("./routes/dash.routes");
const profileRoutes = require("./routes/profile.routes");
const uploadRoutes  = require("./routes/upload.routes");
const aiRoutes      = require("./routes/ai.routes");

const apiProfileRoutes = require("./routes/api/profile.routes");
const apiDashRoutes    = require("./routes/api/dash.routes");
const apiChatRoutes    = require("./routes/api/chat.routes");
const apiUploadRoutes  = require("./routes/api/upload.routes");
const apiAiRoutes = require("./routes/api/ai.routes");

const errorMiddleware = require("./middleware/error.middleware");
const emailQueue      = require("./queue/emailQueue");
const redis           = require("./config/redis");
const protect         = require("./middleware/auth.middleware");

const { createBullBoard } = require("@bull-board/api");
const { BullMQAdapter }   = require("@bull-board/api/bullMQAdapter");
const { ExpressAdapter }  = require("@bull-board/express");

const serverAdapter = new ExpressAdapter().setBasePath("/admin/queues");
createBullBoard({ queues: [new BullMQAdapter(emailQueue)], serverAdapter });

const app = express();

// BUG FIX 1: cookieParser MUST come before express-session when the session
// store reads req.cookies (connect-redis does this). The original code placed
// cookieParser after session, so session cookies were never parsed on the first
// read — users were silently logged out on every cold request.
app.use(cookieParser());

app.use(session({
    store: new RedisStore({ client: redis }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure:   process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge:   7 * 24 * 60 * 60 * 1000
    }
}));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());


app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use("/admin/queues", protect, serverAdapter.getRouter());



// Web routes
app.use(authRoutes);
app.use(callRoutes);
app.use(chatRoutes);
app.use(dashRoutes);
app.use(profileRoutes);
app.use(uploadRoutes);
app.use(aiRoutes);



// API routes
app.use("/api", require("./routes/api/auth.routes"));
app.use("/api", apiDashRoutes);
app.use("/api", apiChatRoutes);
app.use("/api", apiUploadRoutes);
app.use("/api", apiProfileRoutes);
app.use("/api", apiAiRoutes);

// BUG FIX 2: errorMiddleware was placed BEFORE the API routes in the original
// file. Express error middleware only catches errors from routes registered
// BEFORE it. Moved it here so it covers every route.
app.use(errorMiddleware);

module.exports = app;







