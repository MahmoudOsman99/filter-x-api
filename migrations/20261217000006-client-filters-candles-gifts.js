"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("client_filters", "ownership_type", {
      type: Sequelize.STRING(32),
      allowNull: false,
      defaultValue: "purchased",
    });
    await queryInterface.addColumn("client_filters", "label", {
      type: Sequelize.STRING(120),
      allowNull: true,
    });
    await queryInterface.addColumn("client_filters", "received_at", {
      type: Sequelize.DATEONLY,
      allowNull: true,
    });

    await queryInterface.addColumn("filter_candles", "custom_replacement_months", {
      type: Sequelize.DECIMAL(4, 1),
      allowNull: true,
    });
    await queryInterface.addColumn("filter_candles", "custom_replacement_days", {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
    await queryInterface.addColumn("filter_candles", "interval_override_reason", {
      type: Sequelize.TEXT,
      allowNull: true,
    });
    await queryInterface.addColumn("filter_candles", "replacement_interval_source", {
      type: Sequelize.STRING(32),
      allowNull: false,
      defaultValue: "candle_default",
    });
    await queryInterface.addColumn("filter_candles", "supply_source", {
      type: Sequelize.STRING(32),
      allowNull: false,
      defaultValue: "company_stock",
    });
    await queryInterface.addColumn("filter_candles", "gift_delivery_status", {
      type: Sequelize.STRING(32),
      allowNull: false,
      defaultValue: "delivered",
    });

    await queryInterface.createTable("filter_gift_candles", {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      client_filter_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "client_filters", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      candle_type_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "candle_types", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      stage_number: { type: Sequelize.INTEGER, allowNull: true },
      quantity: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      replacement_months: { type: Sequelize.DECIMAL(4, 1), allowNull: true },
      delivery_status: {
        type: Sequelize.STRING(32),
        allowNull: false,
        defaultValue: "pending_pickup",
      },
      delivered_at: { type: Sequelize.DATE, allowNull: true },
      notes: { type: Sequelize.TEXT, allowNull: true },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    await queryInterface.addColumn("technical_visits", "client_filter_id", {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: { model: "client_filters", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });

    await queryInterface.addColumn("visit_details", "filter_candle_id", {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: { model: "filter_candles", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });
    await queryInterface.addColumn("visit_details", "execution_status", {
      type: Sequelize.STRING(24),
      allowNull: false,
      defaultValue: "executed",
    });
    await queryInterface.addColumn("visit_details", "is_extra", {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
    await queryInterface.addColumn("visit_details", "extra_reason", {
      type: Sequelize.TEXT,
      allowNull: true,
    });
    await queryInterface.addColumn("visit_details", "rejection_reason", {
      type: Sequelize.TEXT,
      allowNull: true,
    });
    await queryInterface.addColumn("visit_details", "supply_source", {
      type: Sequelize.STRING(32),
      allowNull: false,
      defaultValue: "company_stock",
    });
    await queryInterface.addColumn("visit_details", "cost_price_snapshot", {
      type: Sequelize.DECIMAL(12, 4),
      allowNull: true,
    });

    await queryInterface.addIndex("client_filters", ["client_id", "is_active"], {
      name: "idx_client_filters_client_active",
    });
    await queryInterface.addIndex(
      "filter_candles",
      ["client_filter_id", "stage_number"],
      {
        unique: true,
        name: "uq_filter_candles_filter_stage",
      }
    );
    await queryInterface.addIndex(
      "filter_candles",
      ["next_change_date", "status"],
      {
        name: "idx_filter_candles_due_status",
      }
    );
  },

  async down(queryInterface) {
    await queryInterface.removeIndex(
      "filter_candles",
      "idx_filter_candles_due_status"
    );
    await queryInterface.removeIndex(
      "filter_candles",
      "uq_filter_candles_filter_stage"
    );
    await queryInterface.removeIndex(
      "client_filters",
      "idx_client_filters_client_active"
    );

    await queryInterface.removeColumn("visit_details", "cost_price_snapshot");
    await queryInterface.removeColumn("visit_details", "supply_source");
    await queryInterface.removeColumn("visit_details", "rejection_reason");
    await queryInterface.removeColumn("visit_details", "extra_reason");
    await queryInterface.removeColumn("visit_details", "is_extra");
    await queryInterface.removeColumn("visit_details", "execution_status");
    await queryInterface.removeColumn("visit_details", "filter_candle_id");
    await queryInterface.removeColumn("technical_visits", "client_filter_id");

    await queryInterface.dropTable("filter_gift_candles");
    await queryInterface.removeColumn("filter_candles", "gift_delivery_status");
    await queryInterface.removeColumn("filter_candles", "supply_source");
    await queryInterface.removeColumn("filter_candles", "replacement_interval_source");
    await queryInterface.removeColumn("filter_candles", "interval_override_reason");
    await queryInterface.removeColumn("filter_candles", "custom_replacement_days");
    await queryInterface.removeColumn("filter_candles", "custom_replacement_months");
    await queryInterface.removeColumn("client_filters", "received_at");
    await queryInterface.removeColumn("client_filters", "label");
    await queryInterface.removeColumn("client_filters", "ownership_type");
  },
};
