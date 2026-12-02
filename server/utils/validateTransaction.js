/**
 * Validates and normalizes transaction payload fields for income/expense endpoints.
 * Ensures no undefined bind parameters are passed to mysql2.
 */
function validateTransactionPayload(body, labelField) {
    const label = typeof body?.[labelField] === "string" ? body[labelField].trim() : "";
    const parsedAmount = Number(body?.amount);
    const dateValue = typeof body?.[`${labelField === "source" ? "income" : "expense"}_date`] === "string"
        ? body[`${labelField === "source" ? "income" : "expense"}_date`].trim()
        : "";
    const notes = body?.notes !== undefined && body?.notes !== null
        ? String(body.notes).trim()
        : "";

    if (!label) {
        return { error: `${labelField === "source" ? "Source" : "Category"} is required.` };
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
        return { error: "Amount must be a positive number." };
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
        return { error: "A valid date (YYYY-MM-DD) is required." };
    }

    return {
        data: {
            label,
            amount: parsedAmount,
            date: dateValue,
            notes
        }
    };
}

module.exports = {
    validateTransactionPayload
};
