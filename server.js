require('node:dns').setDefaultResultOrder('ipv6first');



const dotenv = require('dotenv');
dotenv.config();

const http = require('node:http');
const app = require('./src/app');
const attachWebSocketServer = require('./src/realtime/ws.server');

const PORT = process.env.PORT || 3000;

const server = http.createServer(app);
attachWebSocketServer(server);



server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});