
function createEvidenceReport(incident) {
    const description = String(
        incident.description || ""
    ).trim();

    const report = {
        incidentId: incident.id || "UNKNOWN",
        shipmentId: incident.shipmentId || "UNKNOWN",

        suppliedInformation: [],
        missingInformation: [],
        unverifiedClaims: [],

        source: "User-supplied incident record",

        verificationStatus: "NOT_INDEPENDENTLY_VERIFIED"
    };

    // Record supplied information
    if (description) {
        report.suppliedInformation.push({
            text: description,
            source: "Incident description",
            verified: false
        });
    }

    // Detect shipment delay
    if (/delay|delayed/i.test(description)) {
        report.suppliedInformation.push({
            text: "A shipment delay is reported.",
            source: "Incident description",
            verified: false
        });
    }

    // Detect missing delay reason
    if (/no reason|reason unknown|not provided/i.test(description)) {
        report.missingInformation.push(
            "Confirmed reason for the delay"
        );
    }

    // Detect missing ETA
    if (/no revised eta|eta unavailable|no eta/i.test(description)) {
        report.missingInformation.push(
            "Revised estimated arrival time"
        );
    }

    // Default missing information
    if (report.missingInformation.length === 0) {
        report.missingInformation.push(
            "No additional missing fields identified by basic rules."
        );
    }

    return report;
}

export { createEvidenceReport };
