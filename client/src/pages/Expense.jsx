import TransactionManager from "../components/TransactionManager";

function Expense() {
  return (
    <TransactionManager
      title="Expense"
      endpoint="expense"
      idField="expense_id"
      labelField="category"
      labelTitle="Category"
      dateField="expense_date"
    />
  );
}

export default Expense;
