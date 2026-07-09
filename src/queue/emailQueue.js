const { Queue, Worker } = require("bullmq");
const Redis             = require("ioredis");
const sendVerificationEmail = require("../services/mail.services");

// ✅ FIX (BUG 3): BullMQ requires SEPARATE connections for Queue and Worker.
//    Using the same connection means the Worker's blocking BLPOP commands
//    can starve the Queue's producer commands under load.
const queueConnection = new Redis(process.env.REDIS_URL, {
    maxRetriesPerRequest: null   // required by BullMQ
});

const workerConnection = new Redis(process.env.REDIS_URL, {
    maxRetriesPerRequest: null   // required by BullMQ
});

const emailQueue = new Queue("emails", { connection: queueConnection });

new Worker(
    "emails",
    async (job) => {
        await sendVerificationEmail(job.data.email, job.data.token);
    },
    { connection: workerConnection }
);

module.exports = emailQueue;