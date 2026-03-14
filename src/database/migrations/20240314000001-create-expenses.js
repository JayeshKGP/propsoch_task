"use strict";

module.exports = {
  up: (queryInterface, Sequelize) =>
    queryInterface.createTable("Expenses", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      name: {
        allowNull: false,
        type: Sequelize.STRING,
      },
      amountInINR: {
        allowNull: false,
        type: Sequelize.DECIMAL(10, 2),
      },
      date: {
        allowNull: false,
        type: Sequelize.DATEONLY,
      },
      paidById: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: "Users", key: "id" },
      },
      splitType: {
        allowNull: false,
        type: Sequelize.STRING,
        defaultValue: "EQUAL",
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
    }),

  down: (queryInterface) => queryInterface.dropTable("Expenses"),
};
