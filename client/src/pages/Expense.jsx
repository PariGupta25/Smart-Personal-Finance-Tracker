import TransactionManager from "../components/TransactionManager";

const EXPENSE_SUGGESTIONS = [
  "Food & Dining",
  "Rent & Housing",
  "Transport",
  "Utilities & Bills",
  "Shopping",
  "Healthcare",
  "Entertainment",
  "Education",
  "Other",
];

function Expense() {
  return (
    <TransactionManager
      title="Expenses"
      endpoint="expense"
      idField="expense_id"
      labelField="category"
      labelTitle="Category"
      dateField="expense_date"
      suggestions={EXPENSE_SUGGESTIONS}
    />
  );
}

export default Expense;
