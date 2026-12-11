const mongoose = require("mongoose");

const schemeSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    slug: {
        type: String,
        required: true
    },
    description: String,
    benefits: String,
    eligibility: String,
    application: String,
    documents: [String],
    level: String,
    category: String,
    tags: [String],
    source: String
});

module.exports = mongoose.model("Scheme", schemeSchema);