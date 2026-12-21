'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('visit_details', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      visit_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'technical_visits',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      client_id: {
        type: Sequelize.INTEGER,
        comment: 'معرف العميل',
        allowNull: false,
        references: {
          model: 'clients',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      filter_id: {
        type: Sequelize.INTEGER,
        comment: 'معرف الفلتر',
        references: {
          model: 'filters',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      item_type: {
        type: Sequelize.ENUM('candle', 'spare_part', 'service', 'payment'),
        allowNull: false,
      },
      item_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      item_name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      candle_type_id: {
        type: Sequelize.INTEGER,
        comment: 'معرف نوع الشمعة',
        references: {
          model: 'candle_types',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      spare_part_id: {
        type: Sequelize.INTEGER,
        comment: 'معرف قطعة الغيار',
        references: {
          model: 'spare_parts',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      product_id: {
        type: Sequelize.INTEGER,
        comment: 'معرف المنتج',
        references: {
          model: 'products',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      last_changed_date: {
        type: Sequelize.DATE,
      },
      next_replace_date: {
        type: Sequelize.DATE,
      },
      quantity: {
        type: Sequelize.INTEGER,
        defaultValue: 1,
      },
      unit_price: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
      },
      total_price: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
      },
      notes: {
        type: Sequelize.TEXT,
      },
      is_replaced: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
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

    await queryInterface.addIndex('visit_details', ['visit_id'], { name: 'visit_details_visit_id_idx' });
    await queryInterface.addIndex('visit_details', ['client_id'], { name: 'visit_details_client_id_idx' });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('visit_details', 'visit_details_client_id_idx').catch(() => {});
    await queryInterface.removeIndex('visit_details', 'visit_details_visit_id_idx').catch(() => {});
    await queryInterface.dropTable('visit_details');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_visit_details_item_type";');
  },
};