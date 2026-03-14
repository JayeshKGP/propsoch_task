import Sequelize, { Model } from "sequelize";

class Balance extends Model {
  static init(sequelize) {
    super.init(
      {
        owerId: Sequelize.INTEGER,
        owedToId: Sequelize.INTEGER,
        amountInINR: Sequelize.DECIMAL(10, 2)
      },
      {
        sequelize,
        timestamps: true,
      }
    );

    return this;
  }

  static associate(models) {
    this.belongsTo(models.User, { foreignKey: "owerId", as: "ower" });
    this.belongsTo(models.User, { foreignKey: "owedToId", as: "owedTo" });
  }
}

export default Balance;
