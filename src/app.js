const express = require("express");
const authroutes = require("./routes/auth.routes");
const homeRoutes = require("./routes/home.routes");
const cookieParser = require("cookie-parser");
const path = require('node:path');
const app = express();














app.use(express.static(path.join(__dirname, '..', 'client')));

app.use(express.json());
app.use(cookieParser());
app.use('/', authroutes);  // auth routes
app.use('/home', homeRoutes);  // home routes







// for usinf nodemailer and token verification 

app.get('/confirm-email', (req, res) => {
        res.sendFile(path.join(__dirname, '..', 'client', 'index.html'));
});

app.get('/change-password', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'client', 'index.html'));
});







module.exports = app;