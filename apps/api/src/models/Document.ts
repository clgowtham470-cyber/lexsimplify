import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';

interface DocumentAttributes {
  id: number;
  user_id: number;
  original_filename: string;
  file_type: 'pdf' | 'image';
  file_path: string;
  status: 'processing' | 'done' | 'error';
  raw_text?: string;
  summary?: string;
  missing_clauses?: string[];
  red_flag_count: number;
  created_at?: Date;
  updated_at?: Date;
}

interface DocumentCreationAttributes extends Optional<DocumentAttributes, 'id' | 'status' | 'raw_text' | 'summary' | 'missing_clauses' | 'red_flag_count' | 'created_at' | 'updated_at'> {}

class Document extends Model<DocumentAttributes, DocumentCreationAttributes> implements DocumentAttributes {
  public id!: number;
  public user_id!: number;
  public original_filename!: string;
  public file_type!: 'pdf' | 'image';
  public file_path!: string;
  public status!: 'processing' | 'done' | 'error';
  public raw_text!: string;
  public summary!: string;
  public missing_clauses!: string[];
  public red_flag_count!: number;
  public readonly created_at!: Date;
  public readonly updated_at!: Date;
}

Document.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'users', key: 'id' },
    },
    original_filename: {
      type: DataTypes.STRING(255),
    },
    file_type: {
      type: DataTypes.ENUM('pdf', 'image'),
      allowNull: false,
    },
    file_path: {
      type: DataTypes.STRING(500),
    },
    status: {
      type: DataTypes.ENUM('processing', 'done', 'error'),
      defaultValue: 'processing',
    },
    raw_text: {
      type: DataTypes.TEXT('long'),
    },
    summary: {
      type: DataTypes.TEXT,
    },
    missing_clauses: {
      type: DataTypes.JSON,
    },
    red_flag_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'documents',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [{ fields: ['user_id'] }],
  }
);

export default Document;
