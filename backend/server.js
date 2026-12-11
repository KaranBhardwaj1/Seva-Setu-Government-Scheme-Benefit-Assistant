const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const Scheme = require("./models/Scheme");
const recommendSchemes = require("./utils/eligibilityEngine");

require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.send("SevaSetu AI Backend Running");
});

function escapeRegex(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matches(text, words) {
    return words.some(word =>
        new RegExp("\\b" + escapeRegex(word) + "\\b", "i").test(text)
    );
}

app.get("/schemes", async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 12));
        const search = String(req.query.search || "").trim();

        const query = {
            source: "Kaggle"
        };

        if (search) {
            const regex = new RegExp(escapeRegex(search), "i");

            query.$or = [
                { name: regex },
                { category: regex },
                { tags: regex }
            ];
        }

        const [schemes, total] = await Promise.all([
            Scheme.find(query)
                .select("name category level slug")
                .sort({ name: 1, _id: 1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),

            Scheme.countDocuments(query)
        ]);

        res.json({
            schemes,
            total,
            page,
            totalPages: Math.ceil(total / limit)
        });

    } catch (error) {
        res.status(500).json({
            message: "Error fetching schemes"
        });
    }
});

app.get("/schemes/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid scheme ID"
            });
        }

        const scheme = await Scheme.findOne({
            _id: req.params.id,
            source: "Kaggle"
        }).lean();

        if (!scheme) {
            return res.status(404).json({
                message: "Scheme not found"
            });
        }

        res.json(scheme);

    } catch (error) {
        res.status(500).json({
            message: "Error fetching scheme details"
        });
    }
});

app.post("/check-eligibility", async (req, res) => {
    try {

        const profile = req.body;

        const fields = [
            "age",
            "state",
            "income",
            "occupation",
            "education"
        ];

        if (fields.some(field =>
            profile[field] == null ||
            String(profile[field]).trim() === ""
        )) {
            return res.status(400).json({
                message: "Please fill all details"
            });
        }

        const age = Number(profile.age);
        const income = Number(profile.income);

        if (!Number.isFinite(age) ||
            !Number.isFinite(income) ||
            age < 0 || income < 0) {

            return res.status(400).json({
                message: "Enter valid age and income"
            });
        }

        if (typeof profile.state !== "string" ||
            typeof profile.occupation !== "string" ||
            typeof profile.education !== "string") {

            return res.status(400).json({
                message: "Invalid profile details"
            });
        }

        const schemes = await Scheme.find({
            source: "Kaggle"
        })
        .select("name description eligibility category level tags")
        .lean();

        const results = recommendSchemes(schemes, profile);

        res.json({
            schemes: results,
            message: results.length > 0
                ? "Potential schemes found for your profile"
                : "No relevant schemes found"
        });

    } catch (error) {

        console.log(error.message);

        res.status(500).json({
            message: "Error checking eligibility"
        });
    }
});

app.post("/chat", async (req, res) => {
    try {
        const { message } = req.body;

        if (typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                reply: "Please enter a message"
            });
        }

        const text = message.toLowerCase().trim();

        if (/^(hi|hello|hey)[!.\s]*$/.test(text)) {
            return res.json({
                reply: "Hello! Welcome to SevaSetu AI. How can I help you?"
            });
        }

        const stopWords = [
            "what", "which", "about", "tell", "give",
            "government", "scheme", "schemes", "for",
            "the", "and", "can", "how", "get", "need",
            "want", "are", "any", "benefits"
        ];

        const words = [...new Set(
            text.split(/\W+/).filter(word =>
                word.length > 2 && !stopWords.includes(word)
            )
        )].slice(0, 15);

        if (words.length === 0) {
            return res.json({
                reply: "Please mention the type of scheme you need."
            });
        }

        const schemes = await Scheme.find({
            source: "Kaggle"
        })
        .select("name tags eligibility benefits category")
        .lean();

        const results = [];

        for (const scheme of schemes) {
            let score = 0;

            const tags = (scheme.tags || []).join(" ");

            for (const word of words) {

                if (matches(scheme.name, [word])) {
                    score += 5;
                }

                if (matches(tags, [word])) {
                    score += 4;
                }

                if (matches(scheme.eligibility || "", [word])) {
                    score += 2;
                }
            }

            if (score > 0) {
                results.push({
                    ...scheme,
                    score
                });
            }
        }

        results.sort((a, b) => b.score - a.score);

        const topSchemes = results.slice(0, 3);

        if (topSchemes.length === 0) {
            return res.json({
                reply: "No relevant schemes found. Please provide more details."
            });
        }

        let reply = "Here are some relevant schemes:\n\n";

        topSchemes.forEach((scheme, index) => {
            reply += `${index + 1}. ${scheme.name}\n`;
            reply += `Benefits: ${(scheme.benefits || "Information unavailable").slice(0, 400)}\n\n`;
        });

        reply += "Review the eligibility requirements before applying.";

        res.json({ reply });

    } catch (error) {
        res.status(500).json({
            reply: "Unable to fetch scheme information"
        });
    }
});

const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB Connected Successfully");

        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Server running on port ${PORT}`);
        });
    })
    .catch(error => {
        console.log("MongoDB Connection Error:", error.message);
    });