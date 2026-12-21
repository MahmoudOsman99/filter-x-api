'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('visit_ratings', {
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
        allowNull: false,
        references: {
          model: 'clients',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      technician_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'technicians',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      overall_rating: {
        type: Sequelize.SMALLINT,
        allowNull: false,
      },
      punctuality_rating: {
        type: Sequelize.SMALLINT,
      },
      professionalism_rating: {
        type: Sequelize.SMALLINT,
      },
      work_quality_rating: {
        type: Sequelize.SMALLINT,
      },
      communication_rating: {
        type: Sequelize.SMALLINT,
      },
      client_comments: {
        type: Sequelize.TEXT,
      },
      would_recommend: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      rating_date: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      is_anonymous: {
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

    for (const col of [
      'overall_rating',
      'punctuality_rating',
      'professionalism_rating',
      'work_quality_rating',
      'communication_rating',
    ]) {
      await queryInterface.addConstraint('visit_ratings', {
        fields: [col],
        type: 'check',
        name: `visit_ratings_${col}_check`,
        where: Sequelize.or(
          { [col]: null },
          { [col]: { [Sequelize.Op.between]: [1, 5] } }
        ),
      });
    }
  },

  async down(queryInterface) {
    for (const col of [
      'communication_rating',
      'work_quality_rating',
      'professionalism_rating',
      'punctuality_rating',
      'overall_rating',
    ]) {
      await queryInterface.removeConstraint('visit_ratings', `visit_ratings_${col}_check`).catch(() => {});
    }
    await queryInterface.dropTable('visit_ratings');
  },
};