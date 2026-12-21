"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const technicalVisitColumns = await queryInterface.describeTable(
      "technical_visits"
    );
    const visitDetailColumns = await queryInterface.describeTable(
      "visit_details"
    );

    const addIfMissing = async (table, columns, column, definition) => {
      if (!columns[column]) {
        await queryInterface.addColumn(table, column, definition);
        columns[column] = definition;
      }
    };

    await addIfMissing(
      "technical_visits",
      technicalVisitColumns,
      "reviewed_by",
      {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      }
    );
    await addIfMissing(
      "technical_visits",
      technicalVisitColumns,
      "reviewed_at",
      {
        type: Sequelize.DATE,
        allowNull: true,
      }
    );

    await addIfMissing(
      "visit_details",
      visitDetailColumns,
      "client_filter_id",
      {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "client_filters", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      }
    );
    await addIfMissing(
      "visit_details",
      visitDetailColumns,
      "technician_id",
      {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "technicians", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      }
    );
    await addIfMissing(
      "visit_details",
      visitDetailColumns,
      "description",
      {
        type: Sequelize.TEXT,
        allowNull: true,
      }
    );
    await addIfMissing(
      "visit_details",
      visitDetailColumns,
      "effect_applied_at",
      {
        type: Sequelize.DATE,
        allowNull: true,
      }
    );

    await queryInterface.sequelize.query(
      'ALTER TYPE "enum_technical_visits_status" ADD VALUE IF NOT EXISTS \'needs_revision\';'
    );
  },

  async down(queryInterface) {
    const visitDetailColumns = await queryInterface.describeTable(
      "visit_details"
    );
    const technicalVisitColumns = await queryInterface.describeTable(
      "technical_visits"
    );

    for (const column of [
      "effect_applied_at",
      "description",
      "technician_id",
      "client_filter_id",
    ]) {
      if (visitDetailColumns[column]) {
        await queryInterface.removeColumn("visit_details", column);
      }
    }
    for (const column of ["reviewed_at", "reviewed_by"]) {
      if (technicalVisitColumns[column]) {
        await queryInterface.removeColumn("technical_visits", column);
      }
    }
  },
};
