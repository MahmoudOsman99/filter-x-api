
'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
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
        // onUpdate: 'CASCADE',
        // onDelete: 'CASCADE',
      },
      client_id: {
      type: Sequelize.INTEGER,
      comment: "معرف العميل",
      allowNull: false,
      references: {
        model: "clients",
        key: "id",
      },
    },
     filter_id: {
      type: Sequelize.INTEGER,
      comment: "معرف الفلتر",
      references: {
        model: "filters",
        key: "id",
      },
    },
      item_type: {
        type: Sequelize.ENUM('candle', 'spare_part', 'service', 'payment'),
        allowNull: false,
      },
      item_id: {
        type: Sequelize.INTEGER,
        allowNull: true, // Can be null if item_type is 'service' or 'payment'
      },
      item_name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      candle_type_id: {
        type: Sequelize.INTEGER,
        comment: "معرف نوع الشمعة",
        references: {
          model: 'candle_types',
          key: 'id',
        },
      },
      spare_part_id: {
        type: Sequelize.INTEGER,
        comment: "معرف قطعة الغيار",
        references: {
          model: 'spare_parts',
          key: "id",
        },
      },
      product_id: {
        type: Sequelize.INTEGER,
        comment: "معرف المنتج",
        references: {
          model: 'products',
          key: "id",
        },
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
        type: Sequelize.DECIMAL(8, 2),
        allowNull: false,
      },
      total_price: {
        type: Sequelize.DECIMAL(10, 2),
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
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    });
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.dropTable('visit_details');
  }
};


