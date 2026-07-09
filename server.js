require("dotenv").config();



const required = ['REDIS_URL', 'MONGO_URI', 'JWT_SECRET',  'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY'];
required.forEach(key => {
  if (!process.env[key]) console.warn(`[env] WARNING: ${key} is not set`);
});

const http       = require("http");
const app        = require("./src/app");
const connectDB  = require("./src/config/db");
const initSocket = require("./src/utils/socket");


connectDB();

const server = http.createServer(app);
initSocket(server, app);   // ← both args required

server.listen(3001, () => console.log("Server running on port 3001"));