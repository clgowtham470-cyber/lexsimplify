'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('comparisons', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      document_a_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'documents',
          key: 'id'
        },
        onDelete: 'SET NULL'
      },
      document_b_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'documents',
          key: 'id'
        },
        onDelete: 'SET NULL'
      },
      label_a: {
        type: Sequelize.STRING,
        defaultValue: 'Version A'
      },
      label_b: {
        type: Sequelize.STRING,
        defaultValue: 'Version B'
      },
      status: {
        type: Sequelize.ENUM('processing', 'done', 'error'),
        defaultValue: 'processing'
      },
      change_summary: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      fairness_delta: {
        type: Sequelize.ENUM('more_fair', 'less_fair', 'neutral'),
        allowNull: true
      },
      new_red_flag_count: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      removed_red_flag_count: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      diff_data: {
        type: Sequelize.JSON,
        allowNull: true
      },
      created_at: {
        allowNull: false,
        type: Sequelize.DATE
      },
      updated_at: {
        allowNull: false,
        type: Sequelize.DATE
      }
    });

    await queryInterface.addIndex('comparisons', ['user_id']);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('comparisons');
  }
};
