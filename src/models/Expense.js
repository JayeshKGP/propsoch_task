import Sequelize, { Model } from "sequelize";

class Expense extends Model {
  static init(sequelize) {
    super.init(
      {
        name: Sequelize.STRING,
        amountInINR: Sequelize.DECIMAL(10, 2),
        date: Sequelize.DATEONLY,
        paidById: Sequelize.INTEGER,
        splitType: {
          type: Sequelize.ENUM("EQUAL", "CUSTOM"),
          defaultValue: "EQUAL",
        },
      },
      {
        sequelize,
        timestamps: true,
      }
    );

    return this;
  }

  static associate(models) {
    this.belongsTo(models.User, { foreignKey: "paidById", as: "paidBy" });
    this.hasMany(models.ExpenseMember, { foreignKey: "expenseId", as: "members" });
  }
}

export default Expense;
