import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';

interface ComparisonAttributes {
  id: number;
  user_id: number;
  document_a_id: number | null;
  document_b_id: number | null;
  label_a: string;
  label_b: string;
  status: 'processing' | 'done' | 'error';
  change_summary: string | null;
  fairness_delta: 'more_fair' | 'less_fair' | 'neutral' | null;
  new_red_flag_count: number;
  removed_red_flag_count: number;
  diff_data: any; // JSON
  created_at?: Date;
  updated_at?: Date;
}

interface ComparisonCreationAttributes extends Optional<ComparisonAttributes, 'id' | 'document_a_id' | 'document_b_id' | 'label_a' | 'label_b' | 'status' | 'change_summary' | 'fairness_delta' | 'new_red_flag_count' | 'removed_red_flag_count' | 'diff_data' | 'created_at' | 'updated_at'> {}

class Comparison extends Model<ComparisonAttributes, ComparisonCreationAttributes> implements ComparisonAttributes {
  public id!: number;
  public user_id!: number;
  public document_a_id!: number | null;
  public document_b_id!: number | null;
  public label_a!: string;
  public label_b!: string;
  public status!: 'processing' | 'done' | 'error';
  public change_summary!: string | null;
  public fairness_delta!: 'more_fair' | 'less_fair' | 'neutral' | null;
  public new_red_flag_count!: number;
  public removed_red_flag_count!: number;
  public diff_data!: any;
  public readonly created_at!: Date;
  public readonly updated_at!: Date;
}

Comparison.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    document_a_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    document_b_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    label_a: {
      type: DataTypes.STRING,
      defaultValue: 'Version A',
    },
    label_b: {
      type: DataTypes.STRING,
      defaultValue: 'Version B',
    },
    status: {
      type: DataTypes.ENUM('processing', 'done', 'error'),
      defaultValue: 'processing',
    },
    change_summary: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    fairness_delta: {
      type: DataTypes.ENUM('more_fair', 'less_fair', 'neutral'),
      allowNull: true,
    },
    new_red_flag_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    removed_red_flag_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    diff_data: {
      type: DataTypes.JSON,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'comparisons',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  }
);

export default Comparison;
