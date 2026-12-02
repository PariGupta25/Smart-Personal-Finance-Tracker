import TransactionManager from "../components/TransactionManager";

function Income() {
  return (
    <TransactionManager
      title="Income"
      endpoint="income"
      idField="income_id"
      labelField="source"
      labelTitle="Source"
      dateField="income_date"
    />
  );
}

export default Income;
