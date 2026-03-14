import Sequelize, { Model } from "sequelize";
import bcrypt from "bcryptjs";

class User extends Model {
  static init(sequelize) {
    super.init(
      {
        name: Sequelize.STRING,
        email: {
          type: Sequelize.STRING,
          unique: true,
          allowNull: true,
        },
        password: Sequelize.VIRTUAL,
        password_hash: Sequelize.STRING,
        currency: {
          type: Sequelize.ENUM("INR", "USD", "EUR"),
          defaultValue: "INR",
        },
      },
      {
        sequelize,
        timestamps: true,
        paranoid: true,
      }
    );

    this.addHook("beforeSave", async (user) => {
      if (user.password) {
        user.password_hash = await bcrypt.hash(user.password, 8);
      }
    });

    return this;
  }

  static associate(models) {
    this.hasMany(models.Expense, { foreignKey: "paidById", as: "paidExpenses" });
    this.hasMany(models.ExpenseMember, { foreignKey: "userId", as: "expenseMembers" });
    this.hasMany(models.Balance, { foreignKey: "owerId", as: "owedBalances" });
    this.hasMany(models.Balance, { foreignKey: "owedToId", as: "receivableBalances" });
  }

  checkPassword(password) {
    return bcrypt.compare(password, this.password_hash);
  }
}

export default User;
