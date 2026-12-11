const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

require("dotenv").config();

const mongoose = require("mongoose");
const Scheme = require("./models/Scheme");

async function clearDatabase() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB Connected");

        const result = await Scheme.deleteMany({});

        console.log("Deleted schemes:", result.deletedCount);
        console.log("Scheme collection cleared successfully");

    } catch (error) {
        console.log(error.message);
    } finally {
        await mongoose.disconnect();
    }
}

clearDatabase();