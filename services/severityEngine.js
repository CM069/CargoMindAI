
function calculateSeverity(incident) {
    let score = 0;

    const description = String(
        incident.description || ""
    ).toLowerCase();

    const impact = String(
        incident.impact || ""
    ).toLowerCase();

    const shipmentStatus = String(
        incident.shipmentStatus || ""
    ).toLowerCase();

    const reasons = [];

    // Shipment delay
    if (description.includes("delay")) {
        score += 20;
        reasons.push("Reported shipment delay");
    }

    // Customs issue
    if (
        description.includes("customs") ||
        description.includes("clearance")
    ) {
        score += 25;
        reasons.push("Customs or clearance issue");
    }

    // Cargo damage
    if (
        description.includes("damaged") ||
        description.includes("damage")
    ) {
        score += 35;
        reasons.push("Reported cargo damage");
    }

    // Temperature issue
    if (description.includes("temperature")) {
        score += 25;
        reasons.push("Temperature-related incident");
    }

    // Critical impact
    if (impact === "critical") {
        score += 40;
        reasons.push("Critical impact supplied");
    }

    // Shipment stopped
    if (shipmentStatus === "stopped") {
        score += 25;
        reasons.push("Shipment reported stopped");
    }

    score = Math.min(score, 100);

    let severity = "Low";

    if (score >= 75) {
        severity = "Critical";
    } else if (score >= 50) {
        severity = "High";
    } else if (score >= 20) {
        severity = "Medium";
    }

    return {
        score,
        severity,
        reasons,
        method: "Rule-based scoring",
        requiresHumanReview: true
    };
}

export { calculateSeverity };
