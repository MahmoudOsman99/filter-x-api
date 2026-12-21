'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('filter_candles', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      client_filter_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'client_filters',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      candle_type_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'candle_types',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      stage_number: {
        type: Sequelize.SMALLINT,
        allowNull: true,
      },
      installed_at: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      last_replaced_at: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      next_change_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      last_visit_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'technical_visits',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      last_visit_detail_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'visit_details',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      replaced_by_type: {
        type: Sequelize.ENUM('technician', 'client', 'admin', 'system'),
        allowNull: true,
      },
      replaced_by_user_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      change_reason: {
        type: Sequelize.ENUM(
          'scheduled',
          'early',
          'overdue',
          'customer_self',
          'quality_issue',
          'other'
        ),
        allowNull: true,
      },
      is_early_replacement: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      replacement_count: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      status: {
        type: Sequelize.ENUM('active', 'due_soon', 'overdue', 'replaced'),
        allowNull: false,
        defaultValue: 'active',
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('filter_candles', ['client_filter_id'], {
      name: 'filter_candles_client_filter_id_idx',
    });
    await queryInterface.addIndex('filter_candles', ['candle_type_id'], {
      name: 'filter_candles_candle_type_id_idx',
    });
    await queryInterface.addIndex('filter_candles', ['next_change_date'], {
      name: 'filter_candles_next_change_date_idx',
    });
    await queryInterface.addIndex('filter_candles', ['status', 'next_change_date'], {
      name: 'filter_candles_status_next_change_idx',
    });
    await queryInterface.addIndex('filter_candles', ['change_reason'], {
      name: 'filter_candles_change_reason_idx',
    });
    await queryInterface.addIndex('filter_candles', ['last_visit_detail_id'], {
      name: 'filter_candles_last_visit_detail_id_idx',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('filter_candles', 'filter_candles_last_visit_detail_id_idx').catch(() => {});
    await queryInterface.removeIndex('filter_candles', 'filter_candles_change_reason_idx').catch(() => {});
    await queryInterface.removeIndex('filter_candles', 'filter_candles_status_next_change_idx').catch(() => {});
    await queryInterface.removeIndex('filter_candles', 'filter_candles_next_change_date_idx').catch(() => {});
    await queryInterface.removeIndex('filter_candles', 'filter_candles_candle_type_id_idx').catch(() => {});
    await queryInterface.removeIndex('filter_candles', 'filter_candles_client_filter_id_idx').catch(() => {});
    await queryInterface.dropTable('filter_candles');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_filter_candles_status";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_filter_candles_change_reason";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_filter_candles_replaced_by_type";');
  },
};