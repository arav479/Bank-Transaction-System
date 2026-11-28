const app = require("./app");
const dotenv = require("dotenv");       
const connectDB = require("./config/db");
require("dotenv").config();

connectDB();

app.listen(3000,() => {
    console.log("Server is running at port 3000");
});
