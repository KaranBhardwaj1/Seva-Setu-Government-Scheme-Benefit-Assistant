const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

require("dotenv").config();

const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const Scheme = require("./models/Scheme");

async function importSchemes() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB Connected Successfully");

        const data = JSON.parse(
            fs.readFileSync(
                path.join(__dirname, "cleaned_schemes.json"),
                "utf8"
            )
        );

        if (!Array.isArray(data) || data.length === 0) {
            throw new Error("Dataset is empty");
        }

        const operations = data.map(scheme => ({
            updateOne: {
                filter: {
                    slug: scheme.slug,
                    source: "Kaggle"
                },
                update: {
                    $set: {
                        name: scheme.name,
                        slug: scheme.slug,
                        description: scheme.description,
                        benefits: scheme.benefits,
                        eligibility: scheme.eligibility,
                        application: scheme.application,
                        documents: scheme.documents
                            ? [scheme.documents]
                            : [],
                        level: scheme.level,
                        category: scheme.category,
                        tags: scheme.tags,
                        source: "Kaggle"
                    }
                },
                upsert: true
            }
        }));

        await Scheme.bulkWrite(operations);

        const total = await Scheme.countDocuments({
            source: "Kaggle"
        });

        console.log("Dataset imported successfully");
        console.log("Total schemes in MongoDB:", total);

    } catch (error) {
        console.log("Error:", error.message);
    } finally {
        await mongoose.disconnect();
    }
}

importSchemes();