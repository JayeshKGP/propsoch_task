import Sequelize, { Model } from "sequelize";

class ExpenseMember extends Model {
  static init(sequelize) {
    super.init(
      {
        expenseId: Sequelize.INTEGER,
        userId: Sequelize.INTEGER,
        shareInINR: Sequelize.DECIMAL(10, 2),
      },
      {
        sequelize,
        timestamps: true,
      }
    );

    return this;
  }

  static associate(models) {
    this.belongsTo(models.Expense, { foreignKey: "expenseId" });
    this.belongsTo(models.User, { foreignKey: "userId", as: "user" });
  }
}

export default ExpenseMember;
