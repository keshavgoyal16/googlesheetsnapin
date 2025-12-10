export default async function run(context: any) {
  try {
    const event = context.event;
    const work = event.work;

    // Convert creation time to IST
    const createdAt = new Date(event.created_at);
    const istTime = new Date(createdAt.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));

    const hour = istTime.getHours();
    const day = istTime.getDay(); // 0 = Sunday, 4 = Thursday

    context.log.info(`Ticket created at IST: ${istTime}`);

    // Update if Thursday between 7 AM and 10 PM
    if (day === 4 && hour >= 7 && hour < 22) {
      await context.api.works.update({
        id: work.id,
        Severity: "high",
      });
      context.log.info(`Updated stage for ${work.id} to high`);
    } else {
      context.log.info(`No update — not in Thursday 7 AM–10 PM IST window.`);
    }

    return { success: true };

  } catch (err: any) {
    context.log.error("Error in update_stage:", err);
    return { error: err.message };
  }
}
