import TransactionManager from "../components/TransactionManager";

const INCOME_SUGGESTIONS = [
  "Salary",
  "Freelance",
  "Investments",
  "Business",
  "Bonus",
  "Gift",
  "Other",
];

function Income() {
  return (
    <TransactionManager
      title="Income"
      endpoint="income"
      idField="income_id"
      labelField="source"
      labelTitle="Source"
      dateField="income_date"
      suggestions={INCOME_SUGGESTIONS}
    />
  );
}

export default Income;
