function sendMockEmail(to, subject, message) {
    console.log("📧 MOCK EMAIL SENT");
    console.log("To: " + to);
    console.log("Subject: " + subject);
    console.log("Message: " + message);
    console.log("-----------------------------------");
}

module.exports = sendMockEmail;
