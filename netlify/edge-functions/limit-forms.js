// Keep normal navigation outside the submission budget.
export default async function limitForms(_request, context) {
  return context.next();
}

export const config = {
  path: ["/login", "/request", "/mfa"],
  method: "POST",
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
