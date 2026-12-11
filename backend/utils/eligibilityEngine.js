const groups = {
    student: /\b(students?|scholarships?|studying)\b/i,
    farmer: /\b(farmers?|cultivators?|agriculturists?)\b/i,
    employed: /\b(employees?|workers?)\b/i,
    unemployed: /\b(unemployed|job seekers?)\b/i,
    retired: /\b(retired|pensioners?)\b/i
};

function checkScheme(scheme, profile) {

    const eligibility = scheme.eligibility || "";
    const name = scheme.name || "";
    const tags = (scheme.tags || []).join(" ");

    const age = Number(profile.age);
    const income = Number(profile.income);
    const occupation = profile.occupation.toLowerCase();
    const state = profile.state.toLowerCase();

    let score = 0;
    let reasons = [];

    const group = groups[occupation];

    if (!group) return null;

    if (!group.test(eligibility) &&
        !group.test(name + " " + tags)) {
        return null;
    }

    if (group.test(eligibility)) {
        score += 10;
        reasons.push("Related beneficiary group");
    }

    if (group.test(name + " " + tags)) {
        score += 5;
    }

    if (scheme.level?.toLowerCase() === "state") {

        const text = (
            eligibility + " " + scheme.description
        ).toLowerCase();

        if (!text.includes(state)) {
            return null;
        }

        score += 5;
        reasons.push("Selected state mentioned");
    }

    const ageRange = eligibility.match(
        /applicant(?:'s age)?\s+(?:must|should)\s+be\s+(?:aged\s+|between\s+)?(\d+)\s*(?:-|to|and)\s*(\d+)\s*years/i
    );

    if (ageRange) {

        const min = Number(ageRange[1]);
        const max = Number(ageRange[2]);

        if (age < min || age > max) {
            return null;
        }

        score += 5;
        reasons.push("Matches detected age range");
    }

    const incomeLimit = eligibility.match(
        /(?:annual family income|annual household income)\s+(?:must|should)\s+not\s+exceed\s+(?:₹|Rs\.?|INR)?\s*([\d,]+(?:\.\d+)?)\s*(lakh|lakhs|crore|crores)?(?=\s*(?:[.;]|$))/i
    );

    if (incomeLimit) {

        let limit = Number(
            incomeLimit[1].replace(/,/g, "")
        );

        const unit = (incomeLimit[2] || "").toLowerCase();

        if (unit.startsWith("lakh")) {
            limit *= 100000;
        }

        if (unit.startsWith("crore")) {
            limit *= 10000000;
        }

        if (income > limit) {
            return null;
        }

        score += 5;
        reasons.push("Matches detected income limit");
    }

    return {
        _id: scheme._id,
        name: scheme.name,
        category: scheme.category,
        level: scheme.level,
        description: (scheme.description || "").slice(0, 250),
        eligibility,
        score,
        reason: reasons.join(", "),
        status: "Potential Match"
    };
}

function recommendSchemes(schemes, profile) {

    return schemes
        .map(scheme => checkScheme(scheme, profile))
        .filter(scheme => scheme !== null)
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);
}

module.exports = recommendSchemes;