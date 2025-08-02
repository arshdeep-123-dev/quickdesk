const mongoose = require("mongoose");
const dotenv = require("dotenv");
const Ticket = require("./models/Ticket");
const User = require("./models/User");

dotenv.config();

mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("✅ MongoDB Connected"))
    .catch(err => {
        console.error("❌ MongoDB Connection Error:", err);
        process.exit(1);
    });

const categories = [
    { name: "Technical", desc: "User is facing a technical problem" },
    { name: "Billing", desc: "Payment or invoice related query" },
    { name: "Account", desc: "Issues related to account access" },
    { name: "Feature Request", desc: "Suggestion for a new feature" }
];

const statuses = ["Open", "In Progress", "Resolved"];

function randomDescription(category) {
    const extras = [
        "This issue started after the last update.",
        "Customer marked it as urgent.",
        "They attached relevant screenshots.",
        "They already tried troubleshooting steps.",
        "Customer is requesting quick resolution."
    ];
    return `${category.desc}. ${extras[Math.floor(Math.random() * extras.length)]}`;
}

// Sample comments for realism
const sampleComments = [
    "Thanks for reporting this, we’re looking into it.",
    "Can you please share more details or screenshots?",
    "This should now be resolved, please confirm.",
    "We have escalated this to our technical team.",
    "Please try logging out and logging back in."
];

async function seedData() {
    try {
        console.log("🗑 Clearing old data...");
        await Ticket.deleteMany({});
        await User.deleteMany({});

        console.log("👥 Creating users...");
        const users = await User.insertMany([
            { name: "Admin User", email: "admin@example.com", password: "123456", role: "admin" },
            { name: "Agent One", email: "agent1@example.com", password: "123456", role: "agent" },
            { name: "Agent Two", email: "agent2@example.com", password: "123456", role: "agent" },
            { name: "Customer One", email: "cust1@example.com", password: "123456", role: "customer" },
            { name: "Customer Two", email: "cust2@example.com", password: "123456", role: "customer" }
        ]);

        const agents = users.filter(u => u.role === "agent");
        const customers = users.filter(u => u.role === "customer");

        console.log("🎫 Creating tickets...");
        const tickets = [];
        for (let i = 0; i < 15; i++) {
            const randomCustomer = customers[Math.floor(Math.random() * customers.length)];
            const randomCategory = categories[Math.floor(Math.random() * categories.length)];
            const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
            const randomDaysAgo = Math.floor(Math.random() * 7);

            let assignedAgent = null;
            if (Math.random() < 0.7) {
                assignedAgent = agents[Math.floor(Math.random() * agents.length)]._id;
            }

            // Generate random comments
            const comments = [];
            const commentCount = Math.floor(Math.random() * 3); // 0–2 comments
            for (let j = 0; j < commentCount; j++) {
                const commenter = Math.random() < 0.5 ? randomCustomer : agents[Math.floor(Math.random() * agents.length)];
                comments.push({
                    user: commenter._id,
                    message: sampleComments[Math.floor(Math.random() * sampleComments.length)],
                    date: new Date(Date.now() - Math.floor(Math.random() * 3) * 24 * 60 * 60 * 1000)
                });
            }

            tickets.push({
                title: `${randomCategory.name} Ticket ${i + 1}`,
                description: randomDescription(randomCategory),
                category: randomCategory.name,
                status: randomStatus,
                createdBy: randomCustomer._id,
                assignedTo: assignedAgent,
                comments,
                createdAt: new Date(Date.now() - randomDaysAgo * 24 * 60 * 60 * 1000)
            });
        }

        await Ticket.insertMany(tickets);
        console.log("✅ Dummy data with comments seeded successfully!");
        process.exit();
    } catch (error) {
        console.error("❌ Error seeding data:", error);
        process.exit(1);
    }
}

seedData();
